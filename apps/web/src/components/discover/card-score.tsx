import { Button } from "~/components/ui/button";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "~/components/ui/hover-card";
import { ScoreDot } from "~/components/ui/score-bar";
import { scoreHref } from "~/lib/token";

// A card's score: the dot and the number. Resting on it, or focusing it,
// shows one line on what it rates, ending in a link to the page that explains
// it ("How it works": the card is about the score, so it needn't say so;
// underlined at rest, as a link inside text is),
// behind the help cursor the signal icons use. Like those icons it is a
// button that does nothing on a click: only the card's link leads to more.
// With a fine pointer it sits above the card's link, so a click on it
// doesn't open the token either; on touch the card's link stays on top, so
// a tap opens the token, as anywhere else on the card. Never inside a <p>:
// the card's content is a <div>.

const rates = "Rates how safely this launch is set up, from 0 to 100.";

type CardScoreProps = {
  score: number;
  /** In a countdown: the score can still change until launch. */
  soFar?: boolean;
  /** The dot and number's text and gap. */
  class?: string;
};

export function CardScore(props: CardScoreProps) {
  return (
    <HoverCard>
      <HoverCardTrigger
        render={(part) => (
          <button
            {...part}
            type="button"
            class="flex shrink-0 rounded-xs pointer-fine:relative pointer-fine:z-10 pointer-fine:cursor-help"
          >
            <ScoreDot value={props.score} class={props.class} />
          </button>
        )}
      />
      {/* Narrower than a hover card's default, so the line ends near the
          edge instead of leaving a gap: a wrapped box keeps its full width. */}
      <HoverCardContent side="top" class="w-61">
        <p>
          {props.soFar ? `${rates} It can change until launch.` : rates}{" "}
          <Button
            href={scoreHref}
            variant="link"
            size="sm"
            class="inline underline decoration-accent-text/40 decoration-[0.1em] underline-offset-[0.2em] not-unavailable:hover:decoration-accent-text"
          >
            How it works
          </Button>
        </p>
      </HoverCardContent>
    </HoverCard>
  );
}
