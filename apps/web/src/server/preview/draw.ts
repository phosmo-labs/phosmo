// Draws a token's share picture, in the look of the site's own
// (public/share.jpg): the iridescent plate with the black logo.
//
// Takumi lays it out and paints it, natively on Bun and Node and as WebAssembly
// on Cloudflare Workers (docs/design/link-previews.md says why it). It gets a
// tree of nodes, not markup, so a name is only ever text. Everything it may use
// is handed to it, and it may fetch nothing.

import "server-only";
import { type Declarations, type Node, render } from "takumi-js";

import { iridescent } from "~/brand/iridescent";
import { lockupFin, lockupViewBox, lockupWordmark } from "~/brand/marks";
import type { ScoreLevel } from "~/components/ui/score-bar";
import { PREVIEW_SIZE } from "~/lib/link-preview";

import type { Card, Fact } from "./card";
import { fontsFor } from "./fonts";
import { pictureBytes } from "./picture";
import { textWidth } from "./text";

// The light theme's colours (src/styles/tokens.css), the quiet one a step
// darker: it stands on colours, and is read at a quarter of its size.
const colors = {
  text: "oklch(21.5% 0.01 252)",
  quiet: "oklch(38% 0.014 252)",
  bad: "oklch(53% 0.2 27)",
  warning: "oklch(45% 0.115 65)",
};
const levels = {
  weak: "oklch(44% 0.17 27)",
  fair: "oklch(61% 0.132 70)",
  strong: "oklch(53% 0.154 148)",
} satisfies Record<ScoreLevel, string>;
/** `fallback-metal` in src/styles/utilities.css, without its fine lines. */
const metal =
  "linear-gradient(to bottom right, #f5f6f7 9.7%, #dee2e5 33%, #f2f4f5 47.6%, #d1d5da 60%, #e5e8eb 76%, #ccd0d5 90.3%)";

/**
 * The line inside a token's picture that sets a pale one apart, as
 * `--color-icon-edge` does in the app. Stronger than there: at 0.1 a white
 * picture's line is the same grey as the plate beside it.
 */
const edge = "rgb(0 0 0 / 0.22)";

const PADDING = 64;
const PICTURE = 300;
/** 1px on the app's largest card, where the picture is 80. In a phone's chat it is that size again. */
const EDGE = PICTURE / 80;
const LOGO_HEIGHT = 34;

const logo = new TextEncoder().encode(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${lockupViewBox}" fill="#0b0d0f">${[
    lockupFin,
    ...lockupWordmark,
  ]
    .map((d) => `<path fill-rule="evenodd" d="${d}"/>`)
    .join("")}</svg>`,
);

// The names the two images go by in the tree.
const LOGO = "logo";
const TOKEN = "token";

const box = (style: Declarations, children: Node[] = []): Node => ({
  type: "container",
  style: { display: "flex", ...style },
  children,
});
const text = (value: string, style: Declarations): Node => ({ type: "text", text: value, style });

/** One line, cut with an ellipsis where it ends. */
const oneLine = { whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } as const;

/** The name as large as its length allows: one line for most, two for the rest. */
function nameSize(name: string): number {
  const width = textWidth(name);
  if (width <= 9) return 128;
  if (width <= 14) return 100;
  return width <= 26 ? 84 : 68;
}

function tokenPicture(card: Card, hasPicture: boolean): Node {
  const shape = { width: PICTURE, height: PICTURE, borderRadius: 42 };
  const picture: Node = hasPicture
    ? { type: "image", src: TOKEN, style: { ...shape, objectFit: "cover" } }
    : box({ ...shape, alignItems: "center", justifyContent: "center", backgroundImage: metal }, [
        text(card.letter, {
          color: card.ink,
          fontSize: PICTURE * 0.6,
          fontWeight: 800,
          lineHeight: 1,
          transform: "skewX(-10deg)",
        }),
      ]);
  return box({ ...shape, position: "relative", flexShrink: 0 }, [
    picture,
    // Over the picture, as in the app.
    box({
      ...shape,
      position: "absolute",
      top: 0,
      left: 0,
      boxShadow: `inset 0 0 0 ${EDGE}px ${edge}`,
    }),
  ]);
}

function factNode(fact: Fact): Node {
  const value = [
    text(fact.value, {
      fontSize: 50,
      fontWeight: 700,
      color: fact.bad ? colors.bad : colors.text,
      lineHeight: 1,
    }),
  ];
  if (fact.level) {
    value.unshift(
      box({ width: 28, height: 28, borderRadius: 14, backgroundColor: levels[fact.level] }),
    );
  }
  if (fact.unit) {
    value.push(text(fact.unit, { fontSize: 36, color: colors.quiet, lineHeight: 1 }));
  }
  return box({ flexDirection: "column", gap: 16 }, [
    text(fact.label, { fontSize: 36, color: colors.quiet, lineHeight: 1 }),
    box({ alignItems: "center", gap: 14 }, value),
  ]);
}

function cardNode(card: Card, hasPicture: boolean): Node {
  const lines = [
    text(card.name, {
      fontSize: nameSize(card.name),
      fontWeight: 700,
      letterSpacing: "-0.02em",
      lineHeight: 1.1,
      lineClamp: 2,
      overflow: "hidden",
      textOverflow: "ellipsis",
      // Korean breaks between words; a word too long for the line, anywhere.
      wordBreak: "keep-all",
      overflowWrap: "anywhere",
    }),
  ];
  if (card.ticker) {
    lines.push(
      text(card.ticker, { ...oneLine, fontSize: 50, color: colors.quiet, lineHeight: 1.2 }),
    );
  }
  if (card.warning) {
    lines.push(
      text(card.warning, { ...oneLine, fontSize: 40, color: colors.warning, lineHeight: 1.2 }),
    );
  }
  const width = PREVIEW_SIZE.width - 2 * PADDING;
  return box(
    {
      ...PREVIEW_SIZE,
      padding: PADDING,
      flexDirection: "column",
      justifyContent: "space-between",
      backgroundImage: iridescent,
      color: colors.text,
      fontWeight: 550,
    },
    [
      box({ width, alignItems: "center", gap: 48 }, [
        tokenPicture(card, hasPicture),
        box({ flexDirection: "column", gap: 10, flexGrow: 1, minWidth: 0 }, lines),
      ]),
      box({ width, justifyContent: "space-between", alignItems: "flex-end" }, [
        box({ gap: 52 }, card.facts.map(factNode)),
        { type: "image", src: LOGO, style: { height: LOGO_HEIGHT } },
      ]),
    ],
  );
}

/** The picture as a JPEG: every site that shows links takes it, and it is a third of a PNG, with no difference to see. */
export async function drawCard(card: Card): Promise<Uint8Array<ArrayBuffer>> {
  const picture = await pictureBytes(card.picture);
  const images = [{ src: LOGO, data: logo }];
  if (picture) images.push({ src: TOKEN, data: picture });
  return render(cardNode(card, Boolean(picture)), {
    ...PREVIEW_SIZE,
    format: "jpeg",
    quality: 90,
    fonts: await fontsFor(
      [card.name, card.ticker, card.warning, ...card.facts.map((fact) => fact.value)].join(" "),
    ),
    // Emoji come from our own font, and nothing else from anywhere.
    emoji: false,
    images: { sources: images, allowUrl: () => false },
  });
}
