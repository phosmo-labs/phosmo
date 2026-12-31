// Making a picture ready needs a real canvas and a real decoder, so it is
// tested in Chromium.

import { expect, test } from "vite-plus/test";

import { type Picture, PICTURE_MIN, readPicture } from "./picture";

type Size = { width: number; height: number };

/** A picture file, painted by the test. */
async function pictureFile(
  { width, height }: Size,
  paint: (context: OffscreenCanvasRenderingContext2D) => void,
  type = "image/png",
): Promise<Blob> {
  const canvas = new OffscreenCanvas(width, height);
  paint(canvas.getContext("2d")!);
  return canvas.convertToBlob({ type });
}

const fill = (color: string) => (context: OffscreenCanvasRenderingContext2D) => {
  context.fillStyle = color;
  context.fillRect(0, 0, context.canvas.width, context.canvas.height);
};

async function made(file: Blob): Promise<Picture> {
  const read = await readPicture(file);
  if ("problem" in read) throw new Error(read.problem);
  return read;
}

async function pixelsOf({ src }: Picture) {
  const image = await createImageBitmap(await (await fetch(src)).blob());
  const context = new OffscreenCanvas(image.width, image.height).getContext("2d")!;
  context.drawImage(image, 0, 0);
  return {
    width: image.width,
    height: image.height,
    at: (x: number, y: number) => [...context.getImageData(x, y, 1, 1).data],
  };
}

test("cuts a wide picture to the square in its middle", async () => {
  const file = await pictureFile({ width: 900, height: 300 }, (context) => {
    fill("#ff0000")(context);
    context.fillStyle = "#0000ff";
    context.fillRect(300, 0, 300, 300);
  });
  const { width, height, at } = await pixelsOf(await made(file));
  expect([width, height]).toEqual([300, 300]);
  // The middle third is all that is left, up to its edges.
  for (const [x, y] of [
    [4, 4],
    [150, 150],
    [295, 295],
  ]) {
    const [red, , blue] = at(x, y);
    expect(blue).toBeGreaterThan(200);
    expect(red).toBeLessThan(40);
  }
});

test("makes a large one smaller, so a draft can keep it", async () => {
  const file = await pictureFile({ width: 2_400, height: 2_400 }, fill("#2f6f4f"));
  const picture = await made(file);
  expect(picture.src).toMatch(/^data:image\/webp/);
  expect(await pixelsOf(picture)).toMatchObject({ width: 1_000, height: 1_000 });
});

test("takes the picture's colour", async () => {
  const { color } = await made(
    await pictureFile({ width: 400, height: 400 }, (context) => {
      fill("#f4f4f4")(context);
      context.fillStyle = "#e0457b";
      context.fillRect(60, 60, 280, 280);
    }),
  );
  const [red, green, blue] = [1, 3, 5].map((at) => Number.parseInt(color.slice(at, at + 2), 16));
  expect(red).toBeGreaterThan(green + 60);
  expect(red).toBeGreaterThan(blue + 30);
});

test("keeps what is see-through", async () => {
  const file = await pictureFile({ width: 300, height: 300 }, (context) => {
    context.fillStyle = "#e0457b";
    context.fillRect(100, 100, 100, 100);
  });
  const { at } = await pixelsOf(await made(file));
  expect(at(10, 10)[3]).toBe(0);
  expect(at(150, 150)[3]).toBe(255);
});

test("says how large a small one is, by its short side", async () => {
  const file = await pictureFile({ width: 600, height: PICTURE_MIN - 1 }, fill("#123456"));
  expect(await readPicture(file)).toEqual({ problem: "small", width: 600, height: 255 });
});

test("refuses what isn't a picture, whatever its name says", async () => {
  const file = new File(["not a picture"], "comet.png", { type: "image/png" });
  expect(await readPicture(file)).toEqual({ problem: "unreadable" });
});
