// A seed's logo colour, as its founders picked it, and the darker ink the
// light theme needs for it. The placeholder cover writes the ticker and the
// fin in this colour on brushed metal: bright for the dark theme, at a fixed
// lightness for the light one (Figma: #FFA921 becomes #A15C00).
//
// Done here rather than with CSS relative colours: browsers don't map an
// out-of-gamut oklch() back into sRGB yet, so a lightness change alone can
// shift the hue. This lowers the chroma until the colour fits instead.

type Oklch = { l: number; c: number; h: number };

/** The light ink: lightness 0.54 and a fifth less chroma, but at least 0.15 so a pale colour still reads, then fitted into sRGB. */
const LIGHT_INK = { l: 0.54, chroma: 0.8, minChroma: 0.15, grey: 0.02 };

const toLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toGamma = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);

function hexToOklch(hex: string): Oklch {
  const n = Number.parseInt(hex.replace("#", ""), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => toLinear(v / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { l: L, c: Math.hypot(A, B), h: Math.atan2(B, A) };
}

/** Linear sRGB channels; any outside 0 to 1 means the colour is out of gamut. */
function oklchToLinear({ l, c, h }: Oklch): [number, number, number] {
  const a = c * Math.cos(h);
  const b = c * Math.sin(h);
  const l3 = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m3 = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s3 = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3,
    -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3,
    -0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * s3,
  ];
}

const inGamut = (color: Oklch) => oklchToLinear(color).every((v) => v >= -1e-4 && v <= 1 + 1e-4);

function toHex(color: Oklch): string {
  return `#${oklchToLinear(color)
    .map((v) =>
      Math.round(Math.min(1, Math.max(0, toGamma(v))) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

/**
 * The ink for each theme: the logo colour itself in dark, and in light the
 * same hue at a fixed, darker lightness, its chroma lowered as far as sRGB
 * needs. Anything that isn't a six-digit hex colour comes back as given.
 */
export function seedInk(color: string): { dark: string; light: string } {
  if (!/^#[\da-f]{6}$/i.test(color)) return { dark: color, light: color };
  const source = hexToOklch(color);
  const light = {
    l: LIGHT_INK.l,
    // A grey has no hue to strengthen: it stays grey.
    c:
      source.c < LIGHT_INK.grey
        ? source.c
        : Math.max(source.c * LIGHT_INK.chroma, LIGHT_INK.minChroma),
    h: source.h,
  };
  // Halve the step toward grey until it fits; a dozen steps is well under 0.001 chroma.
  let low = 0;
  let high = light.c;
  if (!inGamut(light)) {
    for (let i = 0; i < 12; i++) {
      const mid = (low + high) / 2;
      if (inGamut({ ...light, c: mid })) low = mid;
      else high = mid;
    }
    light.c = low;
  }
  return { dark: color.toLowerCase(), light: toHex(light) };
}
