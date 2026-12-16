import Info from "@lucide/solid/icons/info";
import { createMemo, For, Loading, Repeat, Show } from "solid-js";

import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from "~/components/ui/popover";
import { formatCount } from "~/lib/format";
import { getLaunchingSoon, getTopTokens } from "~/lib/tokens";

import { CountdownCard, CountdownCardSkeleton } from "./countdown-card";
import { Lane } from "./lane";
import { TopTokenCard, TopTokenCardSkeleton } from "./top-token-card";

// The lane above Discover's grid: tokens launching soon while countdowns are
// live, else (or while none is counting down) the top tokens by 24h volume.

// Card widths: three Launching soon or four Top tokens cards span a 1280 page.
const soonCard = "w-85 shrink-0 snap-start md:w-102.5";
const topCard = "w-72.5 shrink-0 snap-start md:w-76.25";

export function LaneSlot(props: { countdowns: boolean }) {
  return (
    <Show when={props.countdowns} fallback={<TopTokens />}>
      <LaunchingSoon />
    </Show>
  );
}

function LaunchingSoon() {
  const tokens = createMemo(() => getLaunchingSoon());
  return (
    <Loading
      fallback={
        <Lane title="Launching soon" info={<CountdownInfo />} fit={3} count={0}>
          <Repeat count={3}>
            {() => (
              <li class={soonCard}>
                <CountdownCardSkeleton />
              </li>
            )}
          </Repeat>
        </Lane>
      }
    >
      <Show when={tokens().length > 0} fallback={<TopTokens />}>
        <Lane
          title="Launching soon"
          note={
            <>
              {formatCount(tokens().length)}
              <span class="sr-only"> tokens</span>
            </>
          }
          info={<CountdownInfo />}
          fit={3}
          count={tokens().length}
        >
          <For each={tokens()} keyed={(token) => token.id}>
            {(token) => (
              <li class={soonCard}>
                <CountdownCard token={token()} />
              </li>
            )}
          </For>
        </Lane>
      </Show>
    </Loading>
  );
}

function TopTokens() {
  const tokens = createMemo(() => getTopTokens());
  return (
    <Loading
      fallback={
        <Lane title="Top tokens" note="By 24h volume" fit={4} count={0} listClass="md:gap-5">
          <Repeat count={4}>
            {() => (
              <li class={topCard}>
                <TopTokenCardSkeleton />
              </li>
            )}
          </Repeat>
        </Lane>
      }
    >
      <Show when={tokens().length > 0}>
        <Lane
          title="Top tokens"
          note="By 24h volume"
          fit={4}
          count={tokens().length}
          listClass="md:gap-5"
        >
          <For each={tokens()} keyed={(token) => token.id}>
            {(token) => (
              <li class={topCard}>
                <TopTokenCard token={token()} />
              </li>
            )}
          </For>
        </Lane>
      </Show>
    </Loading>
  );
}

/** What a countdown is, behind the info button beside Launching soon. */
function CountdownInfo() {
  return (
    <Popover>
      <PopoverTrigger
        render={(part) => (
          <button
            {...part}
            type="button"
            aria-label="About countdowns"
            class="inline-flex size-5 shrink-0 items-center justify-center rounded-full text-text-muted transition-colors duration-fast hover:text-text"
          >
            <Info aria-hidden="true" class="size-4" />
          </button>
        )}
      />
      <PopoverContent>
        <PopoverTitle>Countdown</PopoverTitle>
        <PopoverDescription>
          A token can open with a countdown of up to an hour. Commits wait in escrow, and at launch
          everyone who committed buys at one price. If it misses its launch, every commit is
          refunded.
        </PopoverDescription>
      </PopoverContent>
    </Popover>
  );
}
