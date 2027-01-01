// Answers a request for a token's share picture. Drawing one takes the server
// about 20 ms, and anyone can ask, so: only for tokens that exist, one at a
// time, and each picture once as long as it stays the same.

import "server-only";
import { sitePicture } from "~/lib/link-preview";
import { type PageToken, tokenFromParams } from "~/lib/token";
import { getToken } from "~/lib/tokens";

import { type Card, cardFor } from "./card";
import { drawCard } from "./draw";

const MINUTE = 60;
const DAY = 24 * 60 * MINUTE;

/** Pictures kept, the last ones asked for. They are 60 to 110 KB each. */
const KEPT = 100;
/** Pictures waiting to be drawn; past that, the site's own answers. */
const WAITING = 20;

const pictures = new Map<string, Promise<Uint8Array<ArrayBuffer>>>();
let last: Promise<unknown> = Promise.resolve();
let waiting = 0;

/** The card's picture, drawn once the ones before it are, or nothing when too many wait. */
function pictureOf(card: Card): Promise<Uint8Array<ArrayBuffer>> | undefined {
  // What it shows is its key, so a new score or an ended auction draws a new one.
  const key = JSON.stringify(card);
  let picture = pictures.get(key);
  if (!picture) {
    if (waiting >= WAITING) return undefined;
    waiting++;
    picture = last.then(() => drawCard(card)).finally(() => waiting--);
    last = picture.catch(() => pictures.delete(key));
  }
  // To the end of the line, whose first is the next to go.
  pictures.delete(key);
  pictures.set(key, picture);
  if (pictures.size > KEPT) pictures.delete(pictures.keys().next().value ?? "");
  return picture;
}

/** How long a copy stays right, in seconds. Launched, its name and score are final. */
function maxAge(token: PageToken): number {
  if (token.state !== "auction") return DAY;
  const left = Math.floor((Date.parse(token.launchesAt) - Date.now()) / 1000);
  // Bids change the score until the end, and after it the next state is close.
  return left > 0 ? Math.min(left, 5 * MINUTE) : 30;
}

/** In place of one that can't be drawn now: a link still shows a picture, and the next request tries again. */
const sitePictureInstead = () =>
  new Response(null, {
    status: 302,
    headers: { Location: sitePicture.path, "Cache-Control": "no-store" },
  });

export async function tokenPreview(params: {
  chain?: string;
  address?: string;
}): Promise<Response> {
  const link = tokenFromParams(params);
  const token = link && (await getToken(link.id));
  if (!token) {
    return new Response("No token at this address", {
      status: 404,
      // A token may launch there, so not for long.
      headers: { "Cache-Control": `public, max-age=${MINUTE}` },
    });
  }
  try {
    const picture = await pictureOf(cardFor(token));
    if (!picture) return sitePictureInstead();
    return new Response(picture, {
      headers: {
        "Content-Type": "image/jpeg",
        "Content-Length": String(picture.byteLength),
        "Cache-Control": `public, max-age=${maxAge(token)}`,
      },
    });
  } catch (error) {
    console.error("A token's share picture failed to draw", token.id, error);
    return sitePictureInstead();
  }
}
