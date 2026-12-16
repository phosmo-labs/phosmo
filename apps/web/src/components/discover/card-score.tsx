import { Button } from "~/components/ui/button";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "~/components/ui/hover-card";
import { ScoreDot } from "~/components/ui/score-bar";
import { scoreHref } from "~/lib/token";

// A card's score: the dot and the number, a link to the page that explains
// the score. Resting on it shows one line on what it rates and a link to
// that page, behind the help cursor the signal icons use. With a fine
// pointer it sits above the card's link; on touch the card's link stays on
// top, so a tap opens the token, as anywhere else on the card. Never inside
// a <p>: the card's content is a <div>.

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
        href={scoreHref}
        render={(part) => (
          <a
            {...part}
            class="flex shrink-0 rounded-xs pointer-fine:relative pointer-fine:z-10 pointer-fine:cursor-help"
          >
            <ScoreDot value={props.score} class={props.class} />
          </a>
        )}
      />
      <HoverCardContent side="top">
        <p>{props.soFar ? `${rates} Final at launch.` : rates}</p>
        <Button href={scoreHref} variant="link" size="sm" class="self-start">
          How the score works
        </Button>
      </HoverCardContent>
    </HoverCard>
  );
}
