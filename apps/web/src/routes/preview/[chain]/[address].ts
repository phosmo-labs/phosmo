import type { APIEvent } from "filesystem-routing/api";

import { tokenPreview } from "~/server/preview/respond";

// The picture a shared link to a token shows: `/preview/<chain>/<address>`, a
// JPEG. Only the address counts; `v` in a link to it is for caches.

export const GET = ({ params = {} }: APIEvent) => tokenPreview(params);
