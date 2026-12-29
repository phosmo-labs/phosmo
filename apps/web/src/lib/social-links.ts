// The links a founder gives, from whatever they type or paste into the whole
// URL the token page opens. Nothing here asks the site: a link says where to
// look, not that the account is theirs.

import type { TokenLinks } from "~/lib/token";

export type LinkKind = keyof TokenLinks;

const MAX_LENGTH = 200;

/** A URL out of "example.com/me" as well as "https://example.com/me"; nothing for any other scheme. */
function toUrl(text: string): URL | undefined {
  const withScheme = /^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`;
  try {
    const url = new URL(withScheme);
    const web = url.protocol === "https:" || url.protocol === "http:";
    // A name and password before the host only ever disguise where a link leads.
    return web && !url.username && !url.password ? url : undefined;
  } catch {
    return undefined;
  }
}

/** The path on one of the site's own hosts, without slashes at its ends; nothing for another site. */
function pathOn(text: string, hosts: string[]): string | undefined {
  const url = toUrl(text);
  if (!url || !hosts.includes(url.hostname.replace(/^(www|mobile)\./, ""))) return undefined;
  return url.pathname.replace(/^\/+|\/+$/g, "");
}

/** A handle out of "@name", "name" or a link to it. */
const handleIn = (text: string, hosts: string[]) =>
  /^@?\w+$/.test(text) ? text.replace("@", "") : pathOn(text, hosts);

const normalizers = {
  x: (text) => {
    const path = handleIn(text, ["x.com", "twitter.com"]);
    // An account, or a community, which has a number for a name.
    return path && /^(\w{1,15}|i\/communities\/\d+)$/.test(path)
      ? `https://x.com/${path}`
      : undefined;
  },
  telegram: (text) => {
    const path = handleIn(text, ["t.me", "telegram.me"]);
    // A public name, or a private group's invite.
    return path && /^([a-z]\w{3,31}|\+[\w-]{8,}|joinchat\/[\w-]{8,})$/i.test(path)
      ? `https://t.me/${path}`
      : undefined;
  },
  website: (text) => {
    const url = toUrl(text);
    // "localhost" and a bare word are no website; a dot at either end is a typo.
    return url && /^[^.].*\.[^.]{2,}$/.test(url.hostname) ? url.href : undefined;
  },
} satisfies Record<LinkKind, (text: string) => string | undefined>;

/** The whole URL of what was typed; nothing when it isn't one, or when nothing was typed. */
export function toLink(kind: LinkKind, text: string): string | undefined {
  const typed = text.trim();
  if (!typed || typed.length > MAX_LENGTH || /\s/.test(typed)) return undefined;
  return normalizers[kind](typed);
}

/** What to say when `toLink` finds nothing in a text. */
export const linkErrors = {
  x: "That isn't an X name or link",
  telegram: "That isn't a Telegram link",
  website: "That isn't a web address",
} satisfies Record<LinkKind, string>;
