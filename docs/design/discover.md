# Phosmo — Discover and the seed card

**Status:** decided 10 December 2026 for seeds, after review rounds on three looks (A "The line", B "Specimen", C "Phosphor") and their merge, direction D. Wireframes: Figma, "Phosmo — Wireframes", page "Combined direction", in dark and light, desktop and mobile. Parked since 11 December, when quick launch became v1: Discover v1 lists launched tokens, and its token card, chips and hero are in `app-structure.md` and the code (`apps/web/src/components/discover/`). This doc is the record for the Seeds tab and the seed page, which come back with the presale launch: the seed card, raise bar, failed seeds, touch legend and seed-page mockups. Direction, materials and card hover still hold for v1; where v1 differs (the toolbar's chips, the hero copy), v1 wins.

## Direction

D keeps A's minimum line on the raise bar and B's large founder images and short hero, with much less text per card than A: A showed every number and was hard to read at a glance. Cards are the easy view; the table carries the technical data.

- **Materials only in brand moments.** The logo file's materials (chrome, dark chrome, iridescent) appear in the hero and other brand moments, never across the list. C's gradient and glow on almost every card was rejected for that reason.
- **No third font.** Phosmo Sans everywhere, including placeholder tickers. Zalando Sans Expanded stays out of the app: bundle size, and it would need its own changed "1".
- **Subtle "real" effects are discussed first.** Ideas for texture or depth go to review as options before anything is built.

## Hero

- A plate in a toned-down brushed material (dark chrome in dark mode, chrome in light), with the headline, one line of copy and the global stats. No CTA buttons.
- **Headline:** "See through every launch." It aims for a slightly surreal, Y2K ring. **Lede:** "Presale or quick launch, every seed shows its score, vesting and liquidity before you back it." It covers the whole platform and its focus on safety, not presales alone; "back" rather than "commit" because a quick launch is an ordinary buy with Phosmo's features on top.
- **Calm in both themes.** Strong light and dark bands looked loud across a wide plate, so the dark plate is as calm as the light one. Light on light hid the highlight dark mode has, so the light plate gets a faint rim, a white line inside the top, a brighter sheen band and a 1px shade at the bottom. The dark plate matches, except that its bottom shade only dims the rim: a dark row just above the rim looked wrong. On a phone the plate fills its material evenly, with no empty strip at the bottom or right.
- **No mark in the hero.** A large metallic nameplate felt obnoxious, an app-icon badge out of place, and a smaller mark heavy on the textured plate. A small stamp after the headline (flat, pressed or a hallmark) was too small to carry the mark. The header already shows the logo, so the hero stays text only. (v1 differs: the mark is pressed into the plate's far end, large and in the plate's own tone. See `app-structure.md`.)

## Seed card

Slim cards, top to bottom: cover, name, the card's numbers, raise bar with the score at its end. Big numbers make the card tight, which is why the score moved to the bar's end.

- **Cover:** the founder's image, large. A 1px hairline marks where the image meets the card body.
- **No cover image:** a placeholder cover, never a stretched token icon (icons may be low resolution). It is the toned-down brushed metal with the ticker in Phosmo Sans ExtraBold in the seed's logo colour and a small coloured fin top right. Flat, with no lighting effects on the text: the art is generated on the fly. Long tickers need a fitting rule.
- **Name:** the token icon sits inline before it. An empty icon is allowed but discouraged at creation.
- **Metric:** one of the numbers follows the sort. Under the default sort (new backers in 24h), the total backers with a people icon in place of the word, and the 24h gain in green beneath; under Newest, "Created 3h ago".
- **Founder count** stays off the card; the table and the seed page show it.
- **Status:** a failed seed's status dot is red. Chips on a dark cover image get a faint border.

### Raise bar

Option E. The bar has two parts split by the minimum line: a thick part and a slim part. The line flips sides at the minimum, so the layout is fixed in each phase and the thick part is always on the minimum's side.

| State             | Line | Thick part                           | Slim part                    |
| ----------------- | ---- | ------------------------------------ | ---------------------------- |
| Below the minimum | 85%  | fills toward the minimum, monochrome | empty                        |
| Past the minimum  | 15%  | full                                 | fills toward the max in blue |
| Max reached       | 15%  | full, `raise-full`                   | full, `raise-full`           |

- **Max reached** turns the bar and its percent holo lilac, from the logo: a new token `raise-full` (dark `#D3B4F9`, light `#7048C0`). Green was the first idea but clashed with a strong score's green dot at the bar's end.
- **Why E.** A fixed line (the earlier draft) sat near 78% on every card whatever the raise. A proportional line adds no information and doesn't make it clearer. A hybrid (fixed until 100%, then sliding to min/max) left one part saying nothing in each phase: the slim stub never fills before the minimum, the thick part never changes after it, and the percent already says that. Swapping the weights at the minimum broke consistency, and one bar with a second lap wasn't chosen. E keeps the slim weight for the part past the minimum, as the hybrid did.
- **Explained in place**, not in the hero: on desktop a tooltip on the minimum line; on touch, see "Touch" below.
- A raise past 100% will likely become a platform mechanic; the Past minimum filter finds those seeds.

### Score

A dot at the end of the raise bar, tinted by the formula's levels (`score-formula.md`): 75 and up Strong (green), 50–74 Fair (amber), under 50 Weak (red). On desktop it explains itself in place; on touch, see "Touch".

### Token icons

Every token icon has a 1px border in the border token, on cards as well as in the table and list, and so do the placeholder avatars. Any icon can land on a light or a dark card, and a light icon on a light card or a dark one on a dark card needs an edge. In light mode the border stays soft, never a dark ring.

### Failed seeds

A failed seed's cover washes out, photo or placeholder alike: cover at 45%, saturation −60%, token icon at 50%.

## Card hover

The card should feel like one rigid, real card, cheaply.

- **Hover:** the card rises 2px (a translate, like the buttons' linear press, never a scale), gains a soft shadow that isn't overdone, and its border goes stronger: a token `card-hover-border` (light: just short of the strong border; dark: past it). It goes further in dark because the shadow barely shows there. The face turns a touch lighter too, as a raised surface is: half a step in dark, to the page's white in light. The border is neutral, at rest and on hover, whatever the token's colour. An open auction's is blue, a little stronger than the grey ones below it, and goes stronger on hover as well.
- **Pressed:** nothing more with a mouse, since the click leads on at once and dropping back first read as a bounce (2026-12-27). On touch, which has no hover, a small contact shadow shows that the tap landed.
- **Motion:** the whole card moves and nothing inside it moves or scales (no cover zoom); ease-out without overshoot, whole pixels, the shadow faded through opacity.
- **No rest shadow,** so the hover lift reads as the only shadow.
- **Rejected:** a tinted border on token cards. A hint of the picture's colour looked good on one card, but across the grid each edge had a strength of its own and the cards were harder to separate, over a stronger grey too; in the full colour the grid became rows of coloured outlines, and an orange or red one looked like a warning. On the seed card, a fill change on hover (the cover can't tint, so only the body would change and the card would read as two parts); a lit edge, a light line on top and a shade at the bottom (barely visible at 1x, and it sits on the cover photo); 3D parallax (overkill).

## Toolbar

### Filter chips

- **Raised means pressable,** for buttons and chips only; other elements aren't necessarily inset.
- **Selected:** solid and inverted (white with a slightly darker rim in dark, black with a lighter rim in light), with the buttons' edge: a light line inside the top, a soft shade at the bottom and a small drop shadow. The aim is real-looking texture like the buttons and the hero metal.
- **Idle:** the outline button's edge (surface fill, a lighter top border, a faint line at the top).
- One weight, Medium, selected or not.
- On a phone the chip row fades at the screen edge.
- **No "Near graduation" chip:** a token launches straight into its pool, with no bonding curve to leave. A chip for linked accounts is an open question (`open-tasks.md`, "Linked X accounts").

### Past minimum

A filter chip after Live, for seeds whose raise has passed the minimum. Funded, Min met and Last call were considered as shorter names.

### Cards and table

A switch beside the chips toggles cards (the easy view) and the table (the data view, which has room for the founder count and other technical numbers). On a phone, cards and a list.

- **On a phone the cards stay one column, picture on the left,** with the founders band, and the list is the dense view, about nine tokens a screen against two or three cards. A grid of cover tiles, three across, was ruled out: covers were dropped earlier, as they crop and scale badly, and three across at 390 px would cut the name and market cap. A sparkline comes later, on the cards and the table rows (`open-tasks.md`, "Sparklines").

- **Header row untinted.** Its labels, height, rule and the lit sort column already mark it, and a tint would look like the hovered row's band.
- **Pills on the grey table:** a tinted pill gets a faint edge in its own hue (30%), a neutral pill the border token. "Refunds open" is red.
- **Light mode** never shows black borders on the header, the toolbar tabs or the footer.

#### The token table (v1)

Designed in Figma ("Token table / v1" on "Combined direction", dark and light) and built in `components/discover/token-table.tsx`. The board shows the table 1280 px wide, with the New (24h) tip and one row's signals tip drawn open; the phone list and its sort menu sit beside it.

- **Columns:** Token (picture, name over ticker and signals; the row's header) · Score · Market cap · 1h · 24h · Volume (24h) · Holders · New (24h) · Founders · Age. Figures align right, the pair's symbol muted after them. Rows are 56 px, in a bordered box rounded like a card; the hovered row takes `surface-hover`, and the founders' gap follows it. The header row stays untinted: a tint reads like the hovered row, and the labels, the rule and the lit sort column already mark it.
- **Signals after the ticker,** on the name's second line. Tickers are short, so the icons stay close to lined up, and a long name never moves them. Two other places were tried: hugging the name shortens the room a long name has; a cell of their own after the name lines them up, but the longest name on the page pushes every row's icons right.
- **What it earned, then how it launched,** as on the token page: the lock and the LP drops, a thin line, then the violet timer or the lime bolt. On a card the age follows ("6d ago"), and the launch's icon takes the place its clock had: a stopwatch beside a clock was two dials in a row. It says "ago", since a stopwatch beside a bare "3h" reads as time left. A token without signals has no line, and its row starts at the launch.
- **Signals are one button,** on cards too: resting on any icon, or focusing it, opens one tip with every signal, a line each with its icon. Its name lists them short ("Signals: founders locked, LP support, auction launch"), so the row's header reads them briefly; the tip is its description, in full. A grouped popover with more (missing signals, a link to the score page) was considered and left for now: the tip already says what each icon means, and the token page has the rest.
- **1h and 24h:** most tokens are hours old, so 24h is often the change since launch, and 1h shows what is moving now. A token younger than the window shows its change since launch.
- **New (24h)** keeps a short header, explained by the browser's own title on hover: "New holders in the last 24 hours". A tooltip came first and looked bulky over the dense header. Screen readers hear it as the header's description. Touch has no hover; the phone's sort menu names it in full.
- **Widths:** the table from lg (1024 px), every column included; below lg, the list. The name takes whatever width the other columns leave and truncates only there, at any width. Below xl (1280 px) the cells sit closer and the founders show as faces, their names left to screen readers. Only the sorted column makes room for its arrow: the others show a faint two-way arrow on hover or focus, beside the name and outside the column's width.
- **Each row is one link** to the token page, stretched from the name, with the focus ring around the row. The score and the signals keep their tips above it, as on a card.
- **Sorting.** Each chip's order is a column, lit in the header: Trending and Founders locked by New (24h), New by Age (youngest first), Top by Market cap, Strong score by Score. A click on another sortable column re-sorts the chip's list; a second click flips it. Pressing the pressed chip again goes back to its own order; on touch, the line under the chips says so while the table is re-sorted. A column's first click takes its natural direction: most first, and Age youngest first. Token, the signals and Founders don't sort. The server sorts every match, not just those shown, and ties break by new holders, then the newest, then the id, so each token stands on exactly one page.
- **In the URL,** like the chips: `sort` and `dir`, each left out when the chip or the column already says it (`?view=table&sort=mcap` is Trending by market cap, largest first; `/tokens`, which opens as the table, needs only `?sort=mcap`). Only the table reads them: picking a chip (the pressed one too) or the cards drops both, a search on `/tokens` keeps them, and each change replaces the history entry.
- **For screen readers and keyboards:** a sortable header is a button named for its column, with `aria-description="Sortable"` (a header with a tip says the tip first, then "sortable"); only the sorted column carries `aria-sort`; the arrow is decoration. A new sort moves the rows on screen rather than redrawing them, so focus stays on the header, and one status line says "15 tokens, sorted by market cap, largest first".
- **The phone list:** two lines a token, balanced like L1: name and ticker against the market cap, then the score and founders against the figure the list is sorted by. The headers become one sort button beside the view switch, named more fully than the header, since no column stands above it ("↓ New holders", "↓ 1h change"), with a menu of the columns ("Sort by") and the order in the column's words ("Most first", "Newest first"). Sorted by score or market cap, which the row already shows, the figure is the 24h change; sorted by 1h, the 1h change. Signals and age stay on the cards and the token page.

## Loading and empty

- **Loading:** skeletons at the real card and row sizes, in the cards, table, mobile cards and list.
- **Empty:** the app's EmptyState, with copy for each filter.

## View all seeds

Discover's lists end in "View all seeds", in place of "Load more". It opens a browse page: like Discover, with the cards laid out differently; the header search would lead there too. For seeds it isn't designed. v1's page of all tokens, `/tokens`, is built and can be its model: see "All tokens" in `app-structure.md`.

## Touch

On touch, cards don't explain the minimum line or the score in place: long press is unreliable in mobile browsers. Two places explain them instead:

- **The seed page.** Its raise card carries the bar at full width, a status callout and a three-line key (thick part to the minimum, slim blue part toward the max, lilac when full); its score card lists every factor.
- **A card legend.** An info button beside the cards/table switch opens a "How to read a card" sheet: the raise bar's states, the score bands and the numbers.

Both are drafted but not yet reviewed; they are parked with Seeds (`docs/open-tasks.md`, "Seed designs").
