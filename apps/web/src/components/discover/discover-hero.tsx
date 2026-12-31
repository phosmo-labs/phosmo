import Rocket from "@lucide/solid/icons/rocket";
import { createSignal, For, onSettled } from "solid-js";

import { markFin, markHalf, markViewBox } from "~/brand/marks";
import { useOriginRef } from "~/components/app/link-origin";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/cn";
import { launchHref } from "~/lib/token";
import { NetworkMonad, type Web3Icon } from "~/lib/web3-icons";

// Discover's opening: one plate of brushed metal from the logo's materials,
// the headline, a line on launching and one on what every token shows, then
// the one way in: the tokens are right below, so they need no button. The mark
// is pressed into the plate's far end from 480px; a phone has no room for it
// beside the text, and drops the second line. It shows with or without a
// wallet: the server can't tell a locked wallet from an open one, so a hero
// that depended on it would move the page once the wallet answers.
//
// Its Launch button is the page's one primary action, so the header's own
// Launch stays hidden until this one has scrolled under the header
// (data-passed; the hero-launch variants in tokens.css).

/**
 * Where a token can launch, named with its logo. One today; the line is a
 * slot so a second network joins it rather than replacing the wording.
 */
const networks = [{ name: "Monad", Icon: NetworkMonad }] satisfies {
  name: string;
  Icon: Web3Icon;
}[];

export function DiscoverHero(props: { class?: string }) {
  const [passed, setPassed] = createSignal(false);
  const origin = useOriginRef();
  let section: HTMLElement | undefined;

  onSettled(() => {
    const launch = section?.querySelector("[data-hero-launch]");
    if (!launch) return;
    // The header covers the page's top, so under it counts as out of view.
    const header = document.querySelector("header")?.getBoundingClientRect().height ?? 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry) setPassed(!entry.isIntersecting && entry.boundingClientRect.top < header);
      },
      { rootMargin: `-${header}px 0px 0px 0px` },
    );
    observer.observe(launch);
    return () => observer.disconnect();
  });

  return (
    <section
      ref={(el) => (section = el)}
      class={cn(
        "relative flex flex-col gap-4 rounded-2xl plate p-4 md:gap-5 md:rounded-[1.25rem] md:px-7 md:py-6",
        props.class,
      )}
    >
      <div class="flex flex-col gap-2 md:gap-2.5">
        {/* Lit in dark: white at the top right, greying toward the bottom
            left, over the text's own box, with a soft shadow under it. */}
        <h1 class="w-fit text-[1.375rem] leading-7 font-bold tracking-[-0.02em] text-balance [text-shadow:0_1px_1px_var(--plate-text-shade)] md:text-[2rem] md:leading-[2.375rem]">
          See through every launch.
        </h1>
        <div class="text-sm text-text-muted md:text-base md:leading-5">
          <p>
            Launch a token on{" "}
            <For each={networks}>
              {(network) => (
                <span class="font-medium whitespace-nowrap text-text">
                  <network.Icon class="mr-1 inline-block size-4 align-[-0.1875rem] md:size-4.5 md:align-[-0.25rem]" />
                  {network.name}
                </span>
              )}
            </For>{" "}
            in minutes.
          </p>
          <p class="max-md:hidden">
            Every pool is locked for good, and every token shows its score.
          </p>
        </div>
      </div>
      {/* 40 tall like the app's md button, in the hero's smaller type. */}
      <Button
        href={launchHref}
        ref={origin}
        data-hero-launch
        data-passed={passed() ? "" : undefined}
        class="h-10 self-start pr-4.5 pl-4 text-sm shadow-plate-key max-[30rem]:self-stretch [&_svg]:size-4.5"
      >
        <Rocket aria-hidden="true" />
        Launch a token
      </Button>
      <HeroStamp />
    </section>
  );
}

/**
 * The mark debossed into the plate, both halves in one tone: a faint fill with
 * a shade inside the top edge and a light line under the bottom edge (the
 * stamp tokens). The gap between the halves tells them apart.
 */
function HeroStamp() {
  return (
    <svg
      viewBox={markViewBox}
      aria-hidden="true"
      class="pointer-events-none absolute top-1/2 right-6 h-20 w-25 -translate-y-1/2 max-[30rem]:hidden md:right-14 md:h-25 md:w-31.25"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <Deboss id="hero-stamp" />
      </defs>
      <g filter="url(#hero-stamp)">
        <path d={markHalf} />
        <path d={markFin} transform="translate(5.34 9.26)" />
      </g>
    </svg>
  );
}

/**
 * Presses an opaque shape into the plate: fills it with the stamp's tone, then adds a
 * light line below its lower edge and a soft shade inside its top edge. The
 * shape is drawn opaque so its alpha is the shape's own coverage, edges
 * anti-aliased; the tone's translucency comes in here, through the flood.
 */
function Deboss(props: { id: string }) {
  return (
    <filter
      id={props.id}
      x="-2%"
      y="-2%"
      width="104%"
      height="106%"
      color-interpolation-filters="sRGB"
    >
      <feFlood style={{ "flood-color": "var(--stamp-fill)" }} />
      <feComposite in2="SourceAlpha" operator="in" result="fill" />
      {/* The light line: the shape moved down 1.5, outside the shape only. */}
      <feOffset in="SourceAlpha" dy="1.5" result="down" />
      <feComposite in="down" in2="SourceAlpha" operator="out" result="below" />
      <feFlood style={{ "flood-color": "var(--stamp-light)" }} />
      <feComposite in2="below" operator="in" result="line" />
      {/* The shade: the shape moved down 2 and blurred, cut from the shape. */}
      <feOffset in="SourceAlpha" dy="2" result="lowered" />
      <feGaussianBlur in="lowered" stdDeviation="1" result="soft" />
      <feComposite in="SourceAlpha" in2="soft" operator="out" result="rim" />
      <feFlood style={{ "flood-color": "var(--stamp-shade)" }} />
      <feComposite in2="rim" operator="in" result="shade" />
      <feMerge>
        <feMergeNode in="line" />
        <feMergeNode in="fill" />
        <feMergeNode in="shade" />
      </feMerge>
    </filter>
  );
}
