# UI component inventory

Status: 2026-12-04, checked against `@ui-sdk/solid` 0.1.0-beta.23 (its `dist/*.d.ts`) and the `solid-ui-reference` repo (`src/components/ui`). Decides which wrappers get built, so no work goes into components no screen needs. The screens are in `app-structure.md`; the build order is in `ui-components-plan.md`.

An unused wrapper adds nothing to the bundle (tree-shaking drops it), so the cost of building "everything" is work: each wrapper needs tests, a `/dev/ui` section with every state, a dark and light check and upkeep through ui-sdk betas. Hence: build what a screen needs, list what a planned feature will need as **later**, and skip the rest. A skipped component costs one PR when a screen first needs it.

## Build

`part` is the `@ui-sdk/solid/<part>` import; `plain` means Solid and Tailwind only. "solid-ui" names the reference file to read for structure.

| Group      | Component                                                       | Part                | solid-ui              | Used by                                        |
| ---------- | --------------------------------------------------------------- | ------------------- | --------------------- | ---------------------------------------------- |
| Basics     | Button (primary, secondary, ghost, danger; sm, md, lg; loading) | `button`            | `button`              | everywhere                                     |
| Basics     | IconButton                                                      | `button`            | `button` (icon sizes) | copy, info, close, menus                       |
| Basics     | Badge                                                           | plain               | `badge`               | seed states, status chips                      |
| Basics     | ChainBadge                                                      | plain (Web3 Icons)  | –                     | cards, seed page, filter                       |
| Basics     | Spinner                                                         | plain               | `spinner`             | loading buttons, pending tx                    |
| Basics     | Skeleton                                                        | plain               | `skeleton`            | streaming SSR placeholders                     |
| Basics     | Separator                                                       | `separator`         | `separator`           | lists, menus                                   |
| Basics     | Card                                                            | plain               | `card`                | the base surface of SeedCard, CommitBox, stats |
| Basics     | Alert                                                           | plain               | `alert`               | failed, refund-only, wrong network, geo-block  |
| Forms      | Field (label, description, error)                               | `field`, `label`    | `field`, `label`      | every form                                     |
| Forms      | Label (a control and its text)                                  | `label`             | `label`               | options without a description                  |
| Forms      | Input                                                           | `input`             | `input`               | search, handle, Create                         |
| Forms      | AmountInput (tabular, max, token suffix)                        | `input`             | `input-group`         | CommitBox, Create                              |
| Forms      | Textarea                                                        | `textarea`          | `textarea`            | seed text, profile                             |
| Forms      | Checkbox                                                        | `checkbox`          | `checkbox`            | terms, Create options                          |
| Forms      | RadioGroup                                                      | `radio`             | `radio-group`         | Create: launch type, chain                     |
| Forms      | SegmentedControl                                                | `segmented-control` | –                     | MON split steps, Discover status chips         |
| Forms      | Switch                                                          | `switch`            | `switch`              | settings                                       |
| Forms      | Select                                                          | `select`            | `select`              | Discover sort                                  |
| Forms      | Toggle, ToggleGroup                                             | `toggle`            | `toggle`              | watch a seed, Discover filters, grid or list   |
| Forms      | NumberStepper                                                   | `number-input`      | –                     | Create: founder shares                         |
| Forms      | FileInput                                                       | `file-input`        | –                     | Create: the picture                            |
| Overlays   | Dialog                                                          | `dialog`            | `dialog`              | wallet connect, confirmations                  |
| Overlays   | AlertDialog                                                     | `alert-dialog`      | `alert-dialog`        | asking before a loss: a draft, signatures      |
| Overlays   | Drawer                                                          | `drawer`            | `drawer`              | mobile commit sheet                            |
| Overlays   | Popover                                                         | `popover`           | `popover`             | score breakdown on tap                         |
| Overlays   | Tooltip                                                         | `tooltip`           | `tooltip`             | score info icon (hover and tap)                |
| Overlays   | Menu                                                            | `menu`              | `dropdown-menu`       | wallet menu, network filter                    |
| Overlays   | Toast                                                           | solid-sonner        | `sonner`              | tx submitted, confirmed, failed                |
| Navigation | Tabs                                                            | `tabs`              | `tabs`                | Presale/Quick, seed sections                   |
| Navigation | NavLink                                                         | plain `<a>`         | –                     | header nav                                     |
| Navigation | BottomTabBar                                                    | plain               | –                     | mobile nav                                     |
| Navigation | Pagination                                                      | `pagination`        | –                     | all tokens                                     |
| Disclosure | Collapsible                                                     | `collapsible`       | `collapsible`         | "and N more" founders                          |
| Disclosure | Accordion                                                       | `accordion`         | `accordion`           | mobile seed sections                           |
| Data       | Progress                                                        | `progress`          | `progress`            | raise bar                                      |
| Data       | ScoreBar                                                        | `meter`             | –                     | score in cards and on the seed page            |
| Data       | Table                                                           | plain               | `table`               | activity, Portfolio                            |
| Data       | Avatar, AvatarStack                                             | `avatar`            | `avatar`              | founders, profiles                             |
| Data       | Address (mono, `…` truncation, copy)                            | plain               | –                     | contracts, wallets, tx hashes                  |
| Data       | Amount, Price (up/down)                                         | plain               | –                     | stats, cards, Portfolio                        |
| Data       | Countdown                                                       | plain               | –                     | time left, vesting                             |
| Data       | EmptyState                                                      | plain               | `empty`               | empty lists                                    |

Notes:

- **ScoreBar is a meter, not a progress bar.** A score is a reading within a range, so ui-sdk's `meter` gives the right role; `progress` is for the raise, which moves toward a goal.
- **AmountInput does not use `number-input`.** ui-sdk's NumberInput holds a JS `number` (`value?: number | null`), which can't carry 18-decimal token amounts. AmountInput is an Input that keeps a decimal string, parsed to a bigint at the edge. NumberStepper does use it, for small numbers changed by one step.
- **FileInput has no cropper**: Create cuts a picture to the square in its middle by itself, which suits most logos. Add `image-cropper` if founders ask for it.
- **Kbd moves to later**: no screen shows shortcuts yet, but keyboard shortcuts and a site-wide command palette are planned (see Later). Whether search lives in the palette, in its own field or both is decided with the search screen.
- **Card and Alert are added** to Basics: the plan's Composites and seed states need them.
- **Label is added** to Forms: a checkbox or radio with only a line of text needs a label that dims with its disabled control; a plain `<label>` doesn't.
- **AmountInput takes "," as the point**: a decimal keypad types the locale's separator, which is "," in much of Europe.
- **Toast uses solid-sonner**, not ui-sdk's `toast`: its stack and motion look smoother. ui-sdk's version sat beside it on `/dev/ui` for comparison until 2026-12-08 (removed; in git history as `toast-sdk.tsx`). Sonner renders outside the top layer, so `Toaster` wraps it in a persistent top-layer element (`bindPersistentLayer`) to stay above modals.
- **Menu keeps ui-sdk's name**, not solid-ui's DropdownMenu, so its docs read straight onto the wrapper. No submenus or shortcuts yet: no screen has one.
- **Sheets on phones are a per-use choice**: `presentation` decides it for each popup, so nothing is locked in. The defaults: Dialog is `"auto"` (ui-sdk's own default is not), a bottom sheet on a small touch screen, with the Drawer's look (`sheet` in `popup.tsx`), within thumb reach for a task like committing. Menu, Select and Popover keep ui-sdk's default and stay beside their trigger, as native menus on iOS and Android do. A use where the other choice fits better passes `presentation`: `"auto"` for a long list, `"dialog"` for a quick Dialog. The commit sheet can be a Dialog that turns into a sheet, or a Drawer when it needs snap points or the `pointer` driver.
- **Data formatting lives in `lib/format.ts`**, for the components and pages alike; `components/ui` may import it, like `cn`, so it moves with them. One locale (en-US) for now. Amounts are cut to 4 fraction digits (1 when compact) and never rounded up; dust reads "<0.0001". Prices round to 4 significant digits. Amounts stay `bigint` until shown.
- **AlertDialog asks before a loss, Dialog is for everything else**: it has no X, a press outside does nothing, and it stays a small box in the middle on a phone instead of a sheet, so no swipe answers it by accident. The safe answer comes first and has the focus; Escape means no.
- **Countdown shows the two largest units** ("3d 4h", "12m 30s"), ticking each minute and each second in the last hour. The full date shows in its title once the browser knows the reader's time zone.
- **Avatar without a picture** shows a gradient made from the address, stable across visits, with initials when there's a name (not at sm); a square pattern is the alternative the style pass decides on. AvatarStack shows `max` avatars, then "+N".
- **Address** cuts in the middle (`0x71c4…2f00`) and copies with a toast. No explorer link yet: that needs each chain's explorer.
- **Progress turns green at its goal** and caps at 100%; Its raise-past-target rule is an open task. ScoreBar's Weak/Fair/Strong bands start at 50 and 75 (`docs/design/score-formula.md`), copied into the component and checked against `@phosmo/score` by a test.
- **Links are plain `<a>`**: the router claims them and marks the current page (`aria-current="page"`) and the pages under it (`data-active`). NavLink and BottomTabBarItem only style that, so neither imports the router.
- **BottomTabBar is links, not Tabs**: each item is a page. It shows below 768px and sets `--bottom-bar-offset` (`base.css`) while pinned, so toasts and later the sticky commit bar sit above it.
- **Tabs are for sections of one page** (Presale/Quick, the seed sections), with an underline that follows the selection, or `variant="segmented"` for SegmentedControl's filled look; an underline list too long for the screen scrolls sideways.
- **Pagination is always links**: it takes an `href` for each page (ui-sdk's `getHref`), and the address says which page it is. A page can then be opened in a new tab, works without script and is left by Back. "Show more" on Discover is a Button with an `href`, for the same reasons.
- **Toggle is its own wrapper**, not a Button that swaps variant: pressed shows through the fill alone (an outline toggle keeps its border and tints, a ghost one fills like a secondary), the icon shows in both states and `ToggleIcon fill` fills a star or bookmark while pressed. It shares Button's base and sizes. SegmentedControl stays for one of a few labelled options.
- **HoverCard shows a line and a link on hover or focus**: its trigger is a link by default; touch never opens it. First used for a card's score, as a button that does nothing on a click (like the signal icons): one line on what it rates, and a link to `/score`. A founder preview can use it later.
- **Collapsible is one panel, Accordion a set**: the founders' "and N more" is a Collapsible whose trigger names what it adds; the seed page's sections on a phone are an Accordion, one open at a time. Its headers are h3 by default, set per page. Both animate their height, and a closed panel leaves the DOM.

## Later (build when the screen arrives)

| Component                         | Part                        | For                                                                                             |
| --------------------------------- | --------------------------- | ----------------------------------------------------------------------------------------------- |
| Search (Combobox or Autocomplete) | `combobox` / `autocomplete` | search by name, ticker, handle                                                                  |
| DatePicker, TimeInput             | `date-picker`, `time-input` | Create, if a presale gets a start time                                                          |
| ScrollArea                        | `scroll-area`               | only if native scrolling looks wrong in a panel                                                 |
| Kbd, keyboard shortcuts           | plain, `shortcuts`          | shortcuts like the palette on `mod+k`, shown in menus and tooltips                              |
| CommandPalette                    | `command` in a Dialog       | site-wide on `mod+k`: go to a page, find a seed, run an action (connect, switch network, theme) |

## Skip

- **Chat and AI** (solid-ui only): `attachment`, `bubble`, `message`, `message-scroller`, `questionnaire`, `trace`, `code-block`, `delta-bar`, `marker`; ui-sdk `agent`.
- **Desktop-app patterns**: `menubar`, `context-menu`, `navigation-menu`, `sidebar`, `resizable`, `toolbar`.
- **Inputs with no use case**: `color`, `color-picker`, `calendar` (unless DatePicker needs it), `rating`, `slider`, `token-input`, `otp-input`, `password-input` (no email login), `date-input`, `native-select`, `input-otp`.
- **Layout and display with no screen**: `carousel`, `aspect-ratio`, `tree`, `timeline`, `waterfall`, `item`, `button-group`, `direction` (no RTL).
- **Duplicates**: solid-ui `sheet` (Drawer covers it).
- **ui-sdk infrastructure**, used through the parts above, not wrapped on its own: `primitive`, `overlays`, `popup`, `listbox`, `trigger-menu`, `async-options`, `observe`, `gesture`, `history`, `preferences`, `text-match`, `image`.

A skipped component comes back when a screen needs it: move it to Build and give it a PR.
