import Coins from "@lucide/solid/icons/coins";
import Pencil from "@lucide/solid/icons/pencil";
import Share2 from "@lucide/solid/icons/share-2";
import Shield from "@lucide/solid/icons/shield";
import type { JSX } from "@solidjs/web";
import { onSettled, Show } from "solid-js";

import { sideCard } from "~/components/token/section-card";
import { Address, copyToClipboard } from "~/components/ui/address";
import { Button } from "~/components/ui/button";
import { Card } from "~/components/ui/card";
import { scoreLevel, scoreWords } from "~/components/ui/score-bar";
import { addressOnExplorer } from "~/lib/chains";
import { formatCount } from "~/lib/format";
import { YOU } from "~/lib/launch-draft";
import { tokenHref } from "~/lib/token";
import { paths } from "~/router";

import type { Launched as LaunchedToken } from "./create-state";
import { PlanPicture } from "./plan-terms";
import { TermRow } from "./term-row";
import { dayIn, moneyText } from "./words";

/** After the launch: the token's page and its link first, then what happens now. */
export function Launched(props: { token: LaunchedToken }) {
  let title: HTMLHeadingElement | undefined;
  const plan = () => props.token.plan;
  const you = () => plan().founders[0];
  const earns = () => plan().parts.some((part) => part.id === YOU);
  const href = () => tokenHref({ chain: "monad", address: props.token.address });
  const paid = () => {
    const { MON, USDC } = props.token.cost.total;
    return USDC > 0n
      ? `${moneyText(USDC, "USDC")} + ${moneyText(MON, "MON")}`
      : moneyText(MON, "MON");
  };
  const share = () => {
    const url = new URL(href(), location.origin).href;
    if ("share" in navigator && matchMedia("(pointer: coarse)").matches) {
      navigator.share({ title: plan().name, url }).catch(() => {});
    } else {
      copyToClipboard(url, "link");
    }
  };
  // The dialog it came from is gone, and so is the button that opened that.
  onSettled(() => {
    title?.focus({ preventScroll: true });
  });
  return (
    <div class="mx-auto flex w-full max-w-[32rem] flex-col gap-6 pt-4 pb-12 md:pt-8">
      <div class="flex flex-col items-center gap-4 text-center">
        <PlanPicture
          plan={plan()}
          picture={props.token.picture}
          class="size-32 rounded-2xl text-[4.5rem]"
        />
        <div>
          <h1
            ref={(el) => (title = el)}
            tabindex="-1"
            class="text-3xl font-semibold break-words outline-none"
          >
            {plan().name} is live
          </h1>
          <p class="mt-1 text-text-muted">
            Trading started in block {formatCount(props.token.block)}
          </p>
        </div>
        <div class="flex w-full gap-2 md:w-auto">
          <Button href={href()} class="flex-1">
            Open its page
          </Button>
          <Button variant="outline" class="flex-1" onClick={share}>
            <Share2 aria-hidden="true" class="size-4" />
            Share
          </Button>
        </div>
      </div>
      <Card class={sideCard}>
        <dl class="flex flex-col gap-2.5 px-(--card-inset)">
          <TermRow label="Address">
            <Address
              value={props.token.address}
              explorer={addressOnExplorer("monad", props.token.address)}
              // Its icon lines up with the values, not the space around it.
              class="-mr-2"
            />
          </TermRow>
          <TermRow label="Score">
            {props.token.score}, {scoreWords[scoreLevel(props.token.score)]}
          </TermRow>
          <Show when={you().tokens > 0}>
            <TermRow
              label="You hold"
              sub={you().lockDays > 0 ? `Locked until ${dayIn(you().lockDays)}` : undefined}
            >
              {formatCount(you().tokens)} {plan().ticker}
            </TermRow>
          </Show>
          <TermRow label="Paid">{paid()}</TermRow>
        </dl>
      </Card>
      <Card class={sideCard}>
        <div class="flex flex-col gap-4 px-(--card-inset)">
          <h2 class="text-base font-semibold">What happens now</h2>
          <ul class="flex flex-col gap-2.5 text-text-muted">
            <Next icon={<Shield aria-hidden="true" />}>
              For the first 15 seconds or so, buying costs an extra fee that falls to 0.5%. It goes
              into the pool.
            </Next>
            <Show when={earns()}>
              <Next icon={<Coins aria-hidden="true" />}>
                Your part of the trading fee adds up from the first trade. Claim it in your
                portfolio.
              </Next>
            </Show>
            <Next icon={<Pencil aria-hidden="true" />}>
              You can still change the picture, text and links on the token's page.
            </Next>
          </ul>
          <Button href={paths.portfolio()} variant="link" size="sm" class="self-start">
            Go to your portfolio
          </Button>
        </div>
      </Card>
    </div>
  );
}

function Next(props: { icon: JSX.Element; children: JSX.Element }) {
  return (
    <li class="flex gap-3 [&>svg]:mt-0.75 [&>svg]:size-4 [&>svg]:shrink-0">
      {props.icon}
      <span>{props.children}</span>
    </li>
  );
}
