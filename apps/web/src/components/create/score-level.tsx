import Info from "@lucide/solid/icons/info";
import { For, Show } from "solid-js";

import { TextLink } from "~/components/app/info-page";
import { Badge } from "~/components/ui/badge";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from "~/components/ui/popover";
import {
  FAIR_FROM,
  scoreFills,
  scoreLevel,
  scoreLevels,
  scoreWords,
  STRONG_FROM,
} from "~/components/ui/score-bar";
import { cn } from "~/lib/cn";
import { LOCKED_FROM, scoreHref } from "~/lib/token";

import { useLaunchForm } from "./create-state";

// The word beside the score, and behind it what the word means: the three
// levels, how far it is to the next one, and the way to the page with the
// rest. It opens on hover, and on a press for touch and the keyboard. The page
// opens in a new tab, since a launch is being filled in on this one.

export function ScoreLevel() {
  const form = useLaunchForm();
  const score = () => form.score().score;
  const level = () => scoreLevel(score());
  /** What stands between this level and the next. */
  const next = () => {
    if (level() === "strong") return undefined;
    const unlocked = form
      .plan()
      .founders.some((founder) => founder.tokens > 0 && founder.lockDays < LOCKED_FROM);
    if (unlocked) {
      return `It stays Weak until all founders' tokens are locked for at least ${LOCKED_FROM} days.`;
    }
    const [from, word] =
      level() === "weak" ? [FAIR_FROM, scoreWords.fair] : [STRONG_FROM, scoreWords.strong];
    const missing = from - score();
    return `${missing} more ${missing === 1 ? "point makes" : "points make"} it ${word}.`;
  };
  return (
    <Popover openOnHover delay={300} closeDelay={150}>
      <PopoverTrigger
        render={(part) => (
          <button
            {...part}
            type="button"
            aria-label={`${scoreWords[level()]}: what the score means`}
            class="group relative cursor-pointer rounded-full after:absolute after:-inset-x-1 after:-inset-y-2.5"
          >
            <Badge
              variant={level() === "strong" ? "success" : "neutral"}
              class={cn(
                "gap-1.5 pr-2 transition-colors duration-fast ease-out",
                level() !== "strong" &&
                  "group-hover:bg-surface-hover group-hover:text-text group-aria-expanded:bg-surface-hover group-aria-expanded:text-text",
              )}
            >
              <span class={cn("size-1.5 rounded-full", scoreFills[level()])} />
              {scoreWords[level()]}
              <Info aria-hidden="true" class="-ml-0.5 opacity-70 group-hover:opacity-100" />
            </Badge>
          </button>
        )}
      />
      <PopoverContent align="end" class="gap-3 text-sm">
        <div class="flex flex-col gap-1">
          <PopoverTitle>What the score means</PopoverTitle>
          <PopoverDescription>
            How safely your launch is set up. Everyone sees it with your token.
          </PopoverDescription>
        </div>
        <ul class="-mx-2 flex flex-col">
          <For each={scoreLevels}>
            {(row) => (
              <li
                aria-current={row.level === level() ? "true" : undefined}
                class="flex h-8 items-center gap-2 rounded-md px-2 text-text-muted aria-[current=true]:bg-surface-2 aria-[current=true]:font-medium aria-[current=true]:text-text"
              >
                <span
                  aria-hidden="true"
                  class={cn("size-2 shrink-0 rounded-full", scoreFills[row.level])}
                />
                <span class="flex-1">{scoreWords[row.level]}</span>
                <span class="tabular-nums">{row.range}</span>
              </li>
            )}
          </For>
        </ul>
        <Show when={next()}>
          <p>{next()}</p>
        </Show>
        <TextLink href={scoreHref} newTab class="self-start text-sm">
          How the score works
        </TextLink>
      </PopoverContent>
    </Popover>
  );
}
