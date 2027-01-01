# Link previews

**Status:** built on mock data, 1 January 2027. Still open: the preview of a co-founder's invite, and the site's address (`docs/open-tasks.md`, "Link previews").

What a link to Phosmo shows when someone posts it on X, Telegram, Discord or in a chat: a picture, a title and a line of text. Those services fetch the page, read the tags in its `<head>` and run no scripts.

| Page         | Title and text                                       | Picture                                                               |
| ------------ | ---------------------------------------------------- | --------------------------------------------------------------------- |
| Any page     | The page's own, or the site's where a page sets none | `public/share.jpg`: the black logo on the iridescent plate            |
| A token      | The token page's own                                 | Drawn by the server: its picture, name, ticker and score              |
| In auction   | The same                                             | "Score so far", and the day and time the auction ends, in UTC         |
| Missed       | The same                                             | No score. "Missed its minimum raise, Didn't launch", in red           |
| A known name | The same                                             | "This isn't Circle's USDC" under the ticker (`design/name-checks.md`) |

## How it works in the code

All paths are under `apps/web/src/`.

1. `PageMeta` in `components/app/page-meta.tsx` takes a page's title and text once and writes them as the browser's title, the description and the `og:` tags. `SiteMeta`, in `App.tsx`, writes the site's own first. Of each tag only the last one stays.
2. `lib/link-preview.ts` has the pictures' addresses. They start with `VITE_SITE_ORIGIN`, never with the request's `Host`: that is whatever the sender wrote, and a copy kept by a cache would then point to someone else's site.
3. `server/crawlers.ts` lets a crawler wait for the whole page. Everyone else gets it in pieces, and the tags of a token's page come after the token's data, in a script that puts them in place. A crawler never runs it and would show the site's preview for every token. This also gives it a real 404 for a token that doesn't exist.
4. `routes/preview/[chain]/[address].ts` answers with a token's picture as a JPEG of 1200 by 630. The parts are in `server/preview/`: what it says (`card.ts`), how it looks (`draw.ts`), the fonts (`fonts.ts`) and the answer itself (`respond.ts`).

**Without `VITE_SITE_ORIGIN`** a page has its title, text, type and site name, but no picture and no address: previews take only whole addresses, and a guessed one is worse than none. Nothing fails, so development and CI don't need it. It is baked in by the build.

**If pages are ever cached** at the host or a CDN, the copy for crawlers and the one for people must be kept apart, or not at all. Today nothing caches pages.

## Names nobody checked

Anyone can launch a token under any text, so the picture trusts none of it:

- A name goes into the picture as a node of text, never as markup, so there is nothing to escape.
- Only the first 300 units of a name are read, and 48 characters drawn on two lines at most; 16 of a ticker. `text.ts` takes out what hides text or turns it around, and accents that would pile up.
- The server fetches nothing for a picture. A token's own picture comes from a list that is fixed by the build, and the drawing library may load no address.
- One picture is drawn at a time, in about 20 ms, and on Bun and Node not on the thread that answers requests. The last 100 are kept. When more than 20 wait, or one fails, the answer is a redirect to the site's picture, which isn't cached.

A copy may be kept for a day once a token launched or missed its minimum, for 5 minutes at most during an auction, and never past its end. X and others keep their own copies for longer, whatever we ask. The address therefore ends in `?v=launched-84`: a new state or score is a new address.

**Scripts:** Latin, Vietnamese, Cyrillic, Greek, Devanagari, Arabic, Hebrew, Thai, Japanese, Chinese, Korean and emoji. Letters of others, such as Bengali, Georgian or Khmer, draw as boxes, and the server logs them. Each is one package and one line in `fonts.ts`.

## Drawing the picture

**Chosen: Takumi** (`takumi-js`). It lays out and paints a tree of boxes by itself, natively on Bun and Node and as WebAssembly on Cloudflare Workers, from one import.

Compared on 1 January 2027. Only Takumi was run. The rest comes from the other packages' own files and documentation.

| Library                                  | Licence           | Size                                | Runs on Bun and Node         | On Workers            | For and against                                                                                                |
| ---------------------------------------- | ----------------- | ----------------------------------- | ---------------------------- | --------------------- | -------------------------------------------------------------------------------------------------------------- |
| **Takumi** 2.24                          | MIT or Apache-2.0 | 3.7 MB WebAssembly, 1.5 MB gzipped  | Natively, on its own threads | WebAssembly           | One package from names to picture. Draws our variable fonts in every weight                                    |
| Satori with resvg (`@vercel/og` is both) | MPL-2.0           | 2.1 MB script, 2.5 MB WebAssembly   | On the server's one thread   | WebAssembly           | The best known. Draws variable fonts only in their default weight, so every script would need a bold file more |
| resvg alone                              | MPL-2.0           | 2.5 MB WebAssembly, 0.95 MB gzipped | On the server's one thread   | WebAssembly           | The smallest, but it breaks no lines and cuts no text: we would write that                                     |
| CanvasKit                                | BSD-3-Clause      | 7.5 MB WebAssembly, 3 MB gzipped    | On the server's one thread   | WebAssembly           | Draws anything, but has no layout: we would write that                                                         |
| `sharp`, `@napi-rs/canvas`               | Apache-2.0, MIT   | Native                              | Natively                     | No                    | Rules out the likely host                                                                                      |
| A browser on the server                  | -                 | A whole browser                     | Yes                          | As a separate service | Slow, and a browser that opens text from strangers                                                             |

MPL-2.0 would have been possible next to the BSL, since it covers only its own files. It wasn't what decided.

Takumi drew our cards in 5 to 25 ms natively and in 11 to 67 ms as WebAssembly. The first one takes longer: 70 and 430 ms.

**Not tried yet:** a deploy on Workers. Takumi picks its WebAssembly there by itself, the fonts need no files on disk, and the size fits (64 MiB at most; our server is about 14 MB with Takumi). The free plan doesn't fit: it stops a request after 10 ms of processor time, and a picture takes longer. So it needs the paid plan, and is tested with "SSR on Cloudflare Workers" in `docs/open-tasks.md`.

**Emoji** come from Twemoji. Noto's colour emoji use a newer format (COLRv1) that Takumi draws as nothing.

## The look

The iridescent plate is the brand's material for banners and shared pictures, and never in the product itself (`design/brand-colour.md`). Behind a token it has a quarter less colour than in the site's own picture, so the token's own picture leads. Inside that picture's edge runs a see-through dark line, as in the app, so that a pale picture stands apart from the pale plate. It is stronger here (22% instead of 10%), or a white picture's line would be as grey as the plate beside it. A solid white border was tried: it sets off dark pictures, which need no help, and vanishes on pale ones. The picture, the name in the largest size that fits, and the score in the app's three colours stay readable at the 320 pixels a phone's chat shows. Two others were drawn: a dark card in an iridescent frame, and a dark card in the token's own colour. The full plate won because it stands out in a dark timeline and belongs to the site's own picture at first sight.

**Format:** JPEG, for the site's picture and the tokens'. Every service that shows links takes it. At quality 90 a token's picture is 60 to 100 KB, where a PNG is about 200, and side by side at three times the size they look the same. WebP would save another 30 KB, but not every service names it among the formats it takes, and a picture that doesn't show is worse than a slightly larger one.
