# Phosmo — Brand colour (excerpt)

Excerpt of the logo decision (8–17 November 2026): only the brand system and colour rules the UI needs.

## Brand system (17 November 2026)

Principle: **the shape and the wordmark stay constant; colour and material may change.** Y2K is part of the brand, but not mandatory.

1. **Core (default): black / white.** Near-white on dark (~`#F2F2EF`), near-black on light (~`#111214`).
2. **Materials (Y2K, optional):** chrome, dark chrome, iridescent (CD-like effect, no literal disc). For hero, banners, launch moments, app-icon variants, merch. **Never inside the product UI.**
3. **Dynamic logo colour:** the fin can take a colour for occasions, always with the black/white wordmark, one colour at a time. Reference set: E1 blue `#0587F0`, aqua `#37E2DA`, glow lime `#D4FC28`, phosphor green `#47FD38`, sodium amber `#FFA921`, pink-red `#FC3F79`, holo lilac `#D3B4F9`.
4. **Product accent: E1 blue `#0587F0` — fixed.** Dynamic colours are for the logo/occasions, not the UI.

- Price colours (proposal): up `#4CD33F`, down `#FC3F79`.

## Colour system rules

- Every accent = one 12-step scale + one neutral scale tinted with the same hue (OKLCH-based, not Tailwind defaults).
- Tokens/variables everywhere, never raw hex in code.
- Network colours (Monad, etc.) only as data inside the app, not as themes.
- Avoid violet near Monad’s purple and Base’s blue hue (~263°).
