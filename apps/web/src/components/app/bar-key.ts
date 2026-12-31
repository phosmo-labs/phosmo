// Launch and Connect stand out from the header with the small shadow of the
// connect dialog's wallet buttons and, in dark, a stronger fill (the bar-key
// tokens in tokens.css). They stay the `tinted` and `secondary` buttons they
// are: the classes only set those variants' own colours again on this one
// button, so hover, press, an open popup and reduced motion follow by
// themselves.

/** On a `secondary` button in the header: Connect, or the account. */
export const barKey =
  "shadow-xs [--color-secondary-hover:var(--color-bar-key-hover)] [--color-secondary-pressed:var(--color-bar-key-pressed)] [--color-secondary:var(--color-bar-key)]";

/** On a `tinted` button in the header: Launch. */
export const barKeyAccent =
  "shadow-xs [--color-accent-subtle-hover:var(--color-bar-key-accent-hover)] [--color-accent-subtle-pressed:var(--color-bar-key-accent-pressed)] [--color-accent-subtle:var(--color-bar-key-accent)]";
