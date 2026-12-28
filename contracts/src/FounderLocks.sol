// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import {SafeTransferLib} from "solady/utils/SafeTransferLib.sol";

/// @title Locks on founders' tokens
/// @notice Holds each founder's share of a launch and releases it over time: nothing until `start`,
/// then evenly until `end`. A founder can move either date later, never earlier. Nobody else can
/// change a lock, and there is no admin.
contract FounderLocks {
    struct Lock {
        uint128 amount;
        uint128 claimed;
        uint64 start;
        uint64 end;
    }

    /// @notice How far ahead of today `extend` can move a date, so that a typo can't lock tokens
    /// for good.
    uint256 public constant MAX_AHEAD = 5 * 365 days;

    /// @notice The only address that creates locks.
    address public immutable launcher;

    mapping(address token => mapping(address founder => Lock)) internal _locks;

    event Locked(
        address indexed token, address indexed founder, uint256 amount, uint256 start, uint256 end
    );
    event Extended(address indexed token, address indexed founder, uint256 start, uint256 end);
    event Claimed(address indexed token, address indexed founder, uint256 amount);

    error NotLauncher();
    error LockExists();
    error NoLock();
    error InvalidDates();
    error NothingToClaim();

    /// @dev The launcher deploys this itself and passes its own address.
    // forge-lint: disable-next-line(missing-zero-check)
    constructor(address launcher_) {
        launcher = launcher_;
    }

    /// @notice Takes `amount` from the launcher and locks it for `founder`.
    function lock(address token, address founder, uint128 amount, uint64 start, uint64 end)
        external
    {
        if (msg.sender != launcher) revert NotLauncher();
        if (_locks[token][founder].amount != 0) revert LockExists();
        if (amount == 0) revert NoLock();
        if (end < start) revert InvalidDates();

        _locks[token][founder] = Lock({amount: amount, claimed: 0, start: start, end: end});
        emit Locked(token, founder, amount, start, end);
        SafeTransferLib.safeTransferFrom(token, msg.sender, address(this), amount);
    }

    /// @notice Moves the sender's own lock to later dates. Both dates stay or move later, so at no
    /// moment is more released than under the old dates.
    function extend(address token, uint64 start, uint64 end) external {
        Lock storage l = _locks[token][msg.sender];
        if (l.amount == 0) revert NoLock();

        bool later = start >= l.start && end >= l.end && (start > l.start || end > l.end);
        if (!later || end < start || end > block.timestamp + MAX_AHEAD) revert InvalidDates();

        l.start = start;
        l.end = end;
        emit Extended(token, msg.sender, start, end);
    }

    /// @notice Sends a founder what has been released so far. Anyone can call it; the tokens always
    /// go to the founder.
    function claim(address token, address founder) external returns (uint256 amount) {
        amount = claimable(token, founder);
        if (amount == 0) revert NothingToClaim();

        // `amount` is at most the lock's own amount, which fits.
        // forge-lint: disable-next-line(unsafe-typecast)
        _locks[token][founder].claimed += uint128(amount);
        emit Claimed(token, founder, amount);
        SafeTransferLib.safeTransfer(token, founder, amount);
    }

    /// @notice What `claim` would send now.
    function claimable(address token, address founder) public view returns (uint256) {
        Lock storage l = _locks[token][founder];
        uint256 released = releasedAt(token, founder, block.timestamp);
        // An extended lock can have released less than was claimed before.
        return released > l.claimed ? released - l.claimed : 0;
    }

    /// @notice How much of a lock is released at a time, claimed or not.
    function releasedAt(address token, address founder, uint256 time)
        public
        view
        returns (uint256)
    {
        Lock storage l = _locks[token][founder];
        if (time < l.start) return 0;
        if (time >= l.end) return l.amount;
        return uint256(l.amount) * (time - l.start) / (l.end - l.start);
    }

    function lockOf(address token, address founder) external view returns (Lock memory) {
        return _locks[token][founder];
    }
}
