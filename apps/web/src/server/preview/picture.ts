// A token's own picture, for the share picture to draw. Only files of this
// build: the list is fixed when it is built, so a token's `picture` can name
// one of them or nothing, and never makes the server fetch an address.
//
// The mock tokens' art, like ../tokens-mock.ts. When founders can upload
// pictures, this reads from the place they are kept in, by the upload's own id
// and with a limit on its bytes and its width and height.

import "server-only";
import { inlineBytes } from "./fonts";

const PUBLIC = "../../../public";

const files = import.meta.glob<string>("../../../public/mock-tokens/*.jpg", {
  query: "?inline",
  import: "default",
});

/** The picture's bytes, or nothing when it isn't one of ours. */
export async function pictureBytes(
  path: string | undefined,
): Promise<Uint8Array<ArrayBuffer> | undefined> {
  const load = files[`${PUBLIC}${path}`];
  return load && inlineBytes(await load());
}
