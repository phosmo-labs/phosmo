// A token's picture, made ready in the browser: checked, cropped to a square,
// made smaller, and its colour taken. Drawing it again also drops what a photo
// carries along, like where it was taken. No file leaves the browser here;
// where pictures are kept is behind ./launch-service.ts.

import { colorFromPixels } from "~/lib/picture-color";

export type Picture = {
  /** A data URL until pictures have a place of their own. */
  src: string;
  /** Its colour as #rrggbb. */
  color: string;
};

export type PictureProblem =
  | { problem: "small"; width: number; height: number }
  /** Not a picture, or one this browser can't read. */
  | { problem: "unreadable" };

/** An SVG can hold a script, and an animation would stop at its first frame. */
export const PICTURE_TYPES = ["image/png", "image/jpeg", "image/webp"];
/** Room for a phone's photo. What is kept is far smaller, whatever comes in. */
export const PICTURE_MAX_BYTES = 5_000_000;
/** The token page draws it 120px wide, which is 240 on a sharp screen. */
export const PICTURE_MIN = 256;
/** Enough for the Lightbox on a sharp screen. */
const PICTURE_SIZE = 1_000;
/** The colour needs no more pixels than this, squared. */
const SAMPLE = 32;

function draw(source: ImageBitmap, size: number): CanvasRenderingContext2D {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("No canvas");
  const side = Math.min(source.width, source.height);
  context.imageSmoothingQuality = "high";
  context.drawImage(
    source,
    (source.width - side) / 2,
    (source.height - side) / 2,
    side,
    side,
    0,
    0,
    size,
    size,
  );
  return context;
}

const isOpaque = (pixels: ArrayLike<number>) => {
  for (let i = 3; i < pixels.length; i += 4) if (pixels[i] < 255) return false;
  return true;
};

/** WebP where the browser can write it; else JPEG, or PNG for a picture with see-through parts. */
function encode(canvas: HTMLCanvasElement, opaque: boolean): string {
  const webp = canvas.toDataURL("image/webp", 0.85);
  if (webp.startsWith("data:image/webp")) return webp;
  return opaque ? canvas.toDataURL("image/jpeg", 0.88) : canvas.toDataURL("image/png");
}

/** The picture ready to show and keep, or what is wrong with the file. */
export async function readPicture(file: Blob): Promise<Picture | PictureProblem> {
  let source: ImageBitmap;
  try {
    source = await createImageBitmap(file);
  } catch {
    return { problem: "unreadable" };
  }
  const { width, height } = source;
  try {
    const side = Math.min(width, height);
    if (side < PICTURE_MIN) return { problem: "small", width, height };
    const large = draw(source, Math.min(side, PICTURE_SIZE));
    const { data } = draw(source, SAMPLE).getImageData(0, 0, SAMPLE, SAMPLE);
    return { src: encode(large.canvas, isOpaque(data)), color: colorFromPixels(data) };
  } catch {
    return { problem: "unreadable" };
  } finally {
    source.close();
  }
}
