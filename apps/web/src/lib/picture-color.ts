// A token's picture colour and the inks drawn from it. The colour is stored
// with the token (taken once from the picture at upload); a token without a
// picture takes its hue from its address, as founder avatars do. Cards tint
// their founders band and a faint glow behind the picture with it, and a
// picture-less token draws its first letter in it: as is in dark, and in
// light at a fixed, darker lightness (Figma: #FFA921 becomes #A15C00).
//
// Done here rather than with CSS relative colours: browsers don't map an
// out-of-gamut oklch() back into sRGB yet, so a lightness change alone can
// shift the hue. This lowers the chroma until the colour fits instead.

type Oklch = { l: number; c: number; h: number };

/**
 * The colour of a token that has neither a picture nor an address yet, on
 * Create: a slate, so its card reads as a placeholder beside real ones.
 */
export const PLACEHOLDER_COLOR = "#8196b5";

/**
 * The light ink: lightness 0.54 and a fifth less chroma, but at least 0.15 so
 * a pale colour still reads, then fitted into sRGB. A grey has no hue to
 * strengthen and stays grey; between `grey` and `pale` the least chroma grows
 * from one to the other, so a slate stays a slate and doesn't turn blue.
 */
const LIGHT_INK = { l: 0.54, chroma: 0.8, minChroma: 0.15, grey: 0.02, pale: 0.1 };

function lightChroma(chroma: number): number {
  const { grey, pale, minChroma } = LIGHT_INK;
  if (chroma < grey) return chroma;
  const along = Math.min(1, (chroma - grey) / (pale - grey));
  return Math.max(chroma * LIGHT_INK.chroma, grey + along * (minChroma - grey));
}

const toLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toGamma = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);

function hexToOklch(hex: string): Oklch {
  const n = Number.parseInt(hex.replace("#", ""), 16);
  return rgbToOklch((n >> 16) & 255, (n >> 8) & 255, n & 255);
}

/** From channels of 0 to 255. */
function rgbToOklch(red: number, green: number, blue: number): Oklch {
  const [r, g, b] = [red, green, blue].map((v) => toLinear(v / 255));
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

/** The colour itself, its chroma lowered until it fits in sRGB. */
function fitted(color: Oklch): Oklch {
  if (inGamut(color)) return color;
  // Halve the step toward grey until it fits; a dozen steps is well under 0.001 chroma.
  let low = 0;
  let high = color.c;
  for (let i = 0; i < 12; i++) {
    const mid = (low + high) / 2;
    if (inGamut({ ...color, c: mid })) low = mid;
    else high = mid;
  }
  return { ...color, c: low };
}

/** Light and vivid, as far as sRGB allows: it tints a band and draws a letter in dark, like a picked colour. */
const FROM_HUE = { l: 0.8, c: 0.15 };

/** A picture colour for a hue in degrees, as a token without a picture gets from its address. */
export function colorFromHue(hue: number): string {
  return toHex(fitted({ l: FROM_HUE.l, c: FROM_HUE.c, h: (hue * Math.PI) / 180 }));
}

/**
 * The ink for each theme: the picture colour itself in dark, and in light
 * the same hue at a fixed, darker lightness, its chroma lowered as far as
 * sRGB needs. Anything that isn't a six-digit hex colour comes back as given.
 */
export function pictureInk(color: string): { dark: string; light: string } {
  if (!/^#[\da-f]{6}$/i.test(color)) return { dark: color, light: color };
  const source = hexToOklch(color);
  const light = { l: LIGHT_INK.l, c: lightChroma(source.c), h: source.h };
  return { dark: color.toLowerCase(), light: toHex(fitted(light)) };
}

/** Hues are counted in slices this wide, in degrees. */
const SLICE = 15;
/** Below this mean chroma a picture has no colour of its own: a drawing in ink, a grey photo. */
const COLOURLESS = 0.02;
/** A band and a glow have to show on a dark page and on a white one, so the lightness stays between these. */
const PICTURE_LIGHTNESS = { min: 0.6, max: 0.85 };

/**
 * A picture's colour as #rrggbb, from its pixels (RGBA, as a canvas gives
 * them): the strongest hue, not the average, which is brown for most
 * pictures. Vivid pixels count more, so a small bright subject wins over a
 * large dull background.
 */
export function colorFromPixels(pixels: ArrayLike<number>): string {
  const slices = Array.from({ length: 360 / SLICE }, () => ({ l: 0, a: 0, b: 0, weight: 0 }));
  let seen = 0;
  let lightness = 0;
  let chroma = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    const alpha = pixels[i + 3] / 255;
    if (alpha < 0.5) continue;
    const { l, c, h } = rgbToOklch(pixels[i], pixels[i + 1], pixels[i + 2]);
    seen += alpha;
    lightness += l * alpha;
    chroma += c * alpha;
    const degrees = ((h * 180) / Math.PI + 360) % 360;
    const slice = slices[Math.floor(degrees / SLICE) % slices.length];
    const weight = c * c * alpha;
    slice.l += l * weight;
    slice.a += c * Math.cos(h) * weight;
    slice.b += c * Math.sin(h) * weight;
    slice.weight += weight;
  }
  const within = (l: number) => Math.min(PICTURE_LIGHTNESS.max, Math.max(PICTURE_LIGHTNESS.min, l));
  if (seen === 0 || chroma / seen < COLOURLESS) {
    return toHex({ l: within(seen === 0 ? 0 : lightness / seen), c: 0, h: 0 });
  }
  // Each slice with its neighbours, so a hue on a border isn't cut in two.
  const sums = slices.map((slice, i) => {
    const near = [slices.at(i - 1) ?? slice, slice, slices[(i + 1) % slices.length]];
    const add = (key: keyof typeof slice) => near.reduce((sum, part) => sum + part[key], 0);
    return { l: add("l"), a: add("a"), b: add("b"), weight: add("weight") };
  });
  const best = sums.reduce((a, b) => (b.weight > a.weight ? b : a));
  const [a, b] = [best.a / best.weight, best.b / best.weight];
  return toHex(
    fitted({ l: within(best.l / best.weight), c: Math.hypot(a, b), h: Math.atan2(b, a) }),
  );
}
