# What Create needs a service for

**Status:** options, nothing chosen. Prices read on the providers' own pages on 29 December 2026; check them again before deciding.

Create (`/create`) is built, but three things in it have no place of their own yet. All of them sit behind one small interface, `LaunchService` in `apps/web/src/lib/launch-service.ts`, or beside it, so choosing a service changes that file and not the pages.

| What                                | Where it is today                                 | What is missing                                                     |
| ----------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------- |
| The draft                           | In the founder's browser                          | Nothing. It says what someone is about to launch, so it stays there |
| Invites and co-founders' signatures | In the same browser, so a link opens nowhere else | A place all founders can reach for 7 days                           |
| Pictures                            | In the draft, as a WebP of 1,000 × 1,000 at most  | A place with a public address, for as long as the token exists      |

## Invites and signatures

An invite is about 2 KB, or 100 KB with its picture. It is read a few times and is of no use after the launch.

| Option                                     | Cost                                                             | For and against                                                                                                   |
| ------------------------------------------ | ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Cloudflare Workers with a D1 database      | $0 up to 100,000 requests a day, then $5 a month                 | **Recommended.** Nothing runs while nobody uses it, and it fits a deploy of the app there                         |
| No server: the link holds the terms itself | $0                                                               | Each co-founder has to send a second link back with their signature. Long links, and no "1 of 2 signed" by itself |
| Neon (Postgres)                            | $0 with 1 GB, then $0.106 per hour of compute and $0.35 per GB   | A full database, more than this needs                                                                             |
| Supabase (Postgres)                        | $0, but paused after a quiet week; $25 a month without the pause | The pause would break links that are waiting for a signature                                                      |

A stored invite tells our server which wallets are about to launch together. Today the server never learns a wallet's address. Two ways to keep it so: delete an invite at its deadline or launch, or encrypt it in the browser with a key that stands only in the link, after the `#`, which browsers never send.

## Pictures

A picture is about 100 KB, and the copies for the cards about 60 KB more.

| Option              | Cost                                                                                | For and against                                                                                    |
| ------------------- | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Cloudflare R2       | $0 up to 10 GB, about 60,000 tokens, then $0.0185 per GB and month. Reading is free | **Recommended.** We make the smaller copies ourselves, in the browser at upload                    |
| Cloudflare Images   | $5 a month per 100,000 stored, and $1 per 100,000 shown                             | Makes the smaller copies itself. The cost grows with every visit                                   |
| Supabase Storage    | $0 with 1 GB, paused after a quiet week; $25 a month                                | Only if Supabase holds the invites too                                                             |
| IPFS through Pinata | $0 for 500 files, then $20 a month                                                  | The address proves the picture wasn't changed. Slower, and nobody can take down a bad one for good |

**Not priced: checking pictures and texts.** Someone will upload something illegal or a picture that isn't theirs. Before launches open, decide who looks at reports, whether an automatic check runs at upload, and what we then hide. It belongs with "Report a token" in [open-tasks.md](../open-tasks.md).

Whatever is chosen, the server checks an upload again (type, size, and that it is a picture): the checks in `apps/web/src/lib/picture.ts` run in the visitor's browser, which can skip them.
