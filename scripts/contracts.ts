// Runs Foundry on the contracts, the same way for people, agents and CI. A step
// that passes prints one line; one that fails prints everything Foundry said.
//
//   vp run contracts:ready              every check that needs no network
//   vp run contracts:fork [network…]    the tests on copies of Monad and its testnet
//   vp run contracts:mutate <file…>     breaks a contract on purpose, one change at a
//                                       time, and lists the changes no test noticed
//
// contracts/.foundry-version is the version CI installs, and the oldest that works here.

import { basename } from "node:path";

const contracts = `${import.meta.dir}/../contracts`;
const [command, ...args] = process.argv.slice(2);

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

/** Runs forge in contracts/ and resolves to what it printed, or `null` if it failed. */
async function forge(
  step: string,
  forgeArgs: string[],
  env: Record<string, string> = {},
): Promise<string | null> {
  const started = performance.now();
  const child = Bun.spawn(["forge", ...forgeArgs], {
    cwd: contracts,
    env: { ...process.env, ...env },
    stdout: "pipe",
    stderr: "pipe",
  });
  const [out, err, code] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ]);
  const seconds = ((performance.now() - started) / 1000).toFixed(1);
  const tests = out.match(/(\d+) tests passed, 0 failed/)?.[1];
  console.log(`${code ? "✗" : "✓"} ${step}${tests ? `: ${tests} passed` : ""} (${seconds} s)`);
  if (code === 0) return out;
  const profile = env.FOUNDRY_PROFILE ? `FOUNDRY_PROFILE=${env.FOUNDRY_PROFILE} ` : "";
  console.error(`\n${out}${err}\nIn contracts/: ${profile}forge ${forgeArgs.join(" ")}\n`);
  return null;
}

/** Stops at the end of a group of steps if one of them failed, so all their output shows. */
async function all(...steps: Promise<string | null>[]): Promise<string[]> {
  const results = await Promise.all(steps);
  if (results.includes(null)) process.exit(1);
  return results as string[];
}

/** The tests deploy Uniswap's PoolManager, which has a build of its own: see foundry.toml. */
const poolManager = () => forge("Uniswap's PoolManager", ["build"], { FOUNDRY_PROFILE: "v4" });

async function checkVersion() {
  const wanted = (await Bun.file(`${contracts}/.foundry-version`).text()).trim();
  const how = `Install it with \`foundryup --install v${wanted}\` or \`brew install foundry\`: contracts/README.md, "Setup".`;
  if (!Bun.which("forge")) fail(`The contracts need Foundry ${wanted}. ${how}`);
  const version = Bun.spawnSync(["forge", "--version"]).stdout.toString();
  const found = version.match(/\d+\.\d+\.\d+/)?.[0] ?? "unknown";
  if (found === wanted) return;
  if (found === "unknown" || Bun.semver.order(found, wanted) < 0)
    fail(`The contracts need Foundry ${wanted}, and this is ${found}. ${how}`);
  console.log(`Foundry ${found} here, ${wanted} in CI: it may format or warn differently.`);
}

await checkVersion();
switch (command) {
  case "ready":
    await all(
      forge("format", ["fmt", "--check"]),
      forge("lint", ["lint", "--deny", "warnings"]),
      poolManager(),
    );
    await all(forge("tests", ["test", "--deny", "warnings"]));
    break;

  case "fork": {
    const networks = args.length ? args : ["monad", "monad-testnet"];
    // Built first, so that the networks don't both write the same build.
    await all(forge("build", ["build"]));
    await all(
      ...networks.map((network) =>
        forge(`tests on ${network}`, ["test", "--fork-url", network], { FOUNDRY_PROFILE: "fork" }),
      ),
    );
    break;
  }

  case "mutate": {
    if (!args.length) fail("Name the contracts to break, such as src/FounderLocks.sol.");
    await all(poolManager());
    // The invariant tests are too slow to run for every change. Few fuzz runs do: a change
    // that only the thousandth run would notice is a missing unit test anyway.
    const [report] = await all(
      forge(
        `mutations of ${args.map((path) => basename(path)).join(", ")}`,
        ["test", "--mutate", ...args, "--no-match-contract", "Invariants"],
        { FOUNDRY_FUZZ_RUNS: "32" },
      ),
    );
    console.log(report.slice(report.search(/^.*mutat/im)));
    break;
  }

  default:
    fail("Usage: vp run contracts:ready | contracts:fork [network…] | contracts:mutate <file…>");
}
