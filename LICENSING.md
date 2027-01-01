# Licensing

Phosmo's app is source-available under the [Business Source License 1.1](LICENSE.txt) (BSL). Each commit becomes open source under the GNU AGPL v3 or later two years after it was published. The parts others need to trust or build on are MIT from the start: the smart contracts, the generated ABIs, the score formula and the claims portal.

The Licensor is the Phosmo founders, GitHub users [@tgmaurer](https://github.com/tgmaurer) and [@notchus](https://github.com/notchus).

## Which licence applies where

| Folder                                                                                                                                                                      | Licence                                                                       | Why                                                                     |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Everything not listed below (root, `docs/`, `scripts/`)                                                                                                                     | [BSL 1.1](LICENSE.txt), later AGPL                                            | The project as a whole; protects it from copycat launchpads for a while |
| `apps/web/`                                                                                                                                                                 | [BSL 1.1](LICENSE.txt), later AGPL                                            | The web app and its server                                              |
| `indexer/`                                                                                                                                                                  | BSL 1.1, later AGPL, once created                                             | Part of the running service                                             |
| `contracts/`                                                                                                                                                                | [MIT](contracts/LICENSE.txt)                                                  | Anyone can audit, verify and build on what runs on-chain                |
| `contracts/lib/`                                                                                                                                                            | Each source's own, beside its files                                           | Third-party code, copied unchanged                                      |
| `packages/score/`                                                                                                                                                           | [MIT](packages/score/LICENSE.txt)                                             | Anyone can recompute a seed's score                                     |
| `packages/abi/`                                                                                                                                                             | MIT, once created                                                             | Integrators can use the ABIs and addresses freely                       |
| The claims portal app                                                                                                                                                       | MIT, once created                                                             | Users can always claim, even without the Phosmo app                     |
| `apps/web/src/brand/`, the favicons in `apps/web/public/` (`favicon.ico`, `icon.svg`, `icon-96.png`, `apple-touch-icon.png`) and its picture for shared links (`share.jpg`) | All rights reserved, see `TRADEMARKS.md`                                      | Brand files                                                             |
| `apps/web/src/styles/fonts/`                                                                                                                                                | SIL Open Font License 1.1, and CC BY 4.0 for Twemoji's drawings (files there) | Third-party fonts                                                       |
| Logo paths in `apps/web/src/lib/brand-icons.tsx`                                                                                                                            | CC0 (Simple Icons); the logos are their owners' trademarks                    | Links to other sites                                                    |
| Synced skills in `.claude/skills/` (header "Synced from")                                                                                                                   | The source package's licence                                                  | Third-party docs copied from installed packages                         |

The MIT folders never import code from the BSL folders, so they stay MIT on their own. The BSL app may use the MIT packages.

## When code becomes open source

The licence applies to each version separately, and a version is any commit published to github.com/phosmo-labs/phosmo. Two years after a commit first became public, that snapshot of the repository is available under the GNU AGPL v3 or later. To get open code, check out a commit published at least two years ago; `git log` shows its date.

## What you may do now

- Read, fork, modify and redistribute the code.
- Test it, research it and use it for anything that isn't production use, such as running it locally or on a testnet.
- Use it in production for anything other than the service below.

Until a version's Change Date, you may not offer it, or a modified version, to others as a token launch, token creation or token trading service. For other arrangements, open an issue.

## Earlier commits

Commits published before 2026-12-12 were released under the GNU AGPL v3 or later and remain available under that licence.

## Third-party code

Dependencies, `contracts/lib/` and the other third-party files named above keep their own licences.

What our contracts import from `contracts/lib/` is MIT, and `vp run licenses:check` makes sure of it. Uniswap's PoolManager is there too, under Uniswap's own BSL 1.1, with one AGPL file that it uses. Only the tests run it, and none of it is in our contracts.

## Contributions

Phosmo does not accept outside contributions at the moment.

## The brand

The name Phosmo, the logo, the wordmark and the other brand assets are not licensed under any of the licences above. See [TRADEMARKS.md](TRADEMARKS.md).
