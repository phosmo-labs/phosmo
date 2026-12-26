import Compass from "@lucide/solid/icons/compass";
import Rocket from "@lucide/solid/icons/rocket";
import { createSignal, For, onSettled } from "solid-js";

import { markFin, markHalf, markViewBox } from "~/brand/marks";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/cn";
import { launchHref } from "~/lib/token";
import { NetworkMonad, type Web3Icon } from "~/lib/web3-icons";

// Discover's opening for visitors without a wallet: one plate of brushed
// metal from the logo's materials, the headline, a line on launching and one
// on what every token shows, then the two ways in, with the mark pressed into
// the plate's far end on a wide screen. On a phone the second line drops out.
// Anyone with a wallet skips it, a locked one included (showsHero, lib/wallet.ts).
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

// 40 tall like the app's md button, in the hero's smaller type.
const heroButton = "h-10 pr-4.5 pl-4 text-sm [&_svg]:size-4.5 max-md:flex-1";

// A secondary button on the brushed plate: its usual greys sit inside the
// metal's own range, so it blends in, most of all on hover. Here it is a key
// in one solid colour (`plate-key`): near white in light, a step above the
// metal in dark, and on hover a step darker in light and lighter in dark,
// about as far as the primary's blue moves, through the same colour
// transition. A press keeps the hover fill (it only sinks), or steps below
// rest under reduced motion. Its edge is the plate's (`edge-plate-*`): in
// dark a light ring is the highlight, with only a faint line inside the top.
// In light a soft shadow (`plate-key`) sets the pale key off the pale metal,
// and the primary takes it too, so the two keys sit on the plate alike.
const onPlate = [
  "shadow-plate-key [--edge-line:var(--color-edge-plate-line)] [--edge-ring:var(--color-edge-plate-ring)] [--edge-top:var(--color-edge-plate-top)]",
  "bg-plate-key popup-open:bg-plate-key-hover not-unavailable:hover:bg-plate-key-hover motion-safe:not-unavailable:active:bg-plate-key-hover motion-reduce:not-unavailable:active:bg-plate-key-pressed",
];

export function DiscoverHero(props: { exploreHref: string; class?: string }) {
  const [passed, setPassed] = createSignal(false);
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
        "relative flex flex-col gap-4 rounded-2xl plate p-4 md:gap-6 md:rounded-[1.25rem] md:px-9 md:py-7.5",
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
      <div class="flex gap-2">
        <Button
          href={launchHref}
          data-hero-launch
          data-passed={passed() ? "" : undefined}
          class={cn(heroButton, "shadow-plate-key")}
        >
          <Rocket aria-hidden="true" />
          Launch a token
        </Button>
        <Button href={props.exploreHref} variant="secondary" class={cn(heroButton, onPlate)}>
          <Compass aria-hidden="true" />
          Explore tokens
        </Button>
      </div>
      <HeroStamp />
    </section>
  );
}

/**
 * The mark debossed into the plate: each half a faint fill with a shade
 * inside its top edge and a light line under its bottom edge (the stamp
 * tokens). One filter draws both, from each half's own shape.
 */
function HeroStamp() {
  return (
    <svg
      viewBox={markViewBox}
      aria-hidden="true"
      class="pointer-events-none absolute top-1/2 right-18 h-28 w-35 -translate-y-1/2 max-lg:hidden"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <Deboss id="hero-stamp-half" paint="var(--stamp-half)" />
        <Deboss id="hero-stamp-fin" paint="var(--stamp-fin)" />
      </defs>
      <path d={markHalf} filter="url(#hero-stamp-half)" />
      <path d={markFin} transform="translate(5.34 9.26)" filter="url(#hero-stamp-fin)" />
    </svg>
  );
}

/**
 * Presses an opaque shape into the plate: fills it with `paint`, then adds a
 * light line below its lower edge and a soft shade inside its top edge. The
 * shape is drawn opaque so its alpha is the shape's own coverage, edges
 * anti-aliased; the paint's translucency comes in here, through the flood.
 */
function Deboss(props: { id: string; paint: string }) {
  return (
    <filter
      id={props.id}
      x="-2%"
      y="-2%"
      width="104%"
      height="106%"
      color-interpolation-filters="sRGB"
    >
      <feFlood style={{ "flood-color": props.paint }} />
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
