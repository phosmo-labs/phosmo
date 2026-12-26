---
name: commit-and-merge
description: "How Phosmo writes commit messages and squash-merges pull requests, including the squash commit's subject and body. Also how branches are named. Use when committing, writing a commit message, naming or pushing a branch, opening a PR, or merging or squash-merging a PR."
---

<!-- Hand-written, not synced. -->

# Commit and merge

`main` gets one commit per PR, through a squash merge. That commit's message is the permanent record of the change: write it for someone reading `git log` or `git blame` a year from now, who wants to know what changed and why.

## No merge commits on main

`main`'s history is linear. Merge commits are disabled on GitHub, and nothing should bring one in another way.

- Never `git merge` a branch into `main` locally and push it. A branch's work reaches `main` only through its PR's squash merge, or as plain commits made on `main` when the user asks for that.
- Update a local `main` with `git pull --ff-only`. If it refuses because local and remote have diverged, stop and ask; don't let `git pull` create a merge commit.
- On a PR branch, bringing in `main` is fine either way: merging `main` into it gets flattened by the squash. Rebasing it needs a force push, which needs the user's go-ahead.
- Squash is the merge method. GitHub also allows rebase merges; use one only when the user asks for it. A GitHub rebase merge rewrites each commit with the merging account as committer, under that account's primary email, and offers no way to pick another: say so before doing one.

## Branch names

`type/kebab-description`, with the type the PR title will have: `feat/token-page-wallet`, `fix/toast-band`, `test/browser-overlays`, `docs/tidy-design-notes`. Never push or open a PR from a generated name such as `claude/elated-heisenberg-814baf`, nor from one without a type. Renovate's `renovate/…` branches keep theirs.

- Name it before the first push: `git branch -m <type>/<description>`. In a worktree this renames only the branch; the folder keeps its name, which is fine.
- Pushed, but no PR yet: rename it locally, push the new name, and ask before deleting the old one on GitHub.
- With an open PR it is too late to just rename: GitHub closes a PR when its head branch is renamed. See "Doing the merge", step 1.

## Commit messages

- Subject: `type: lowercase description` (`feat`, `fix`, `chore`, `docs`, `refactor`, `test`), imperative, no trailing period.
- Body, when the subject alone doesn't say enough: what is different now and why. One paragraph per line, no hard wrapping; that is how the history here is written.
- Run `vp fmt` before committing, not after every edit. `vp run ready` passes before a PR is opened.
- Commit only when the user asks. Commits on a PR branch may be rough; only the squash message has to be clean.

## Squash-merging a PR

Merge only when the user says to merge that PR. A green CI or an approval is not a request.

### Subject

The PR title as Conventional Commits, description capitalised: `feat: Block hover outside an open menu or select`. GitHub appends ` (#N)`; when passing `--subject` yourself, add it.

### Body

A fresh summary of the whole change: neither the branch's commit list nor the PR description.

- Say what is different after this PR and why. Name what a later reader would trip on: a behaviour change, a breaking or renamed API, a migration, a new convention or dependency, something deliberately left out.
- Scale it to the change: as short as the change allows, longer when it really did more. A small fix can be one sentence; a PR with several distinct parts can have a short paragraph or bullet each. Prefer shorter when in doubt.
- Describe the result, not the path: no "first I tried", "addressed review", "fix typo", "wip".
- Leave out what only served the review: the test plan, screenshots, the **Fallow** section, checklists, file-by-file listings. The `(#N)` link keeps the PR description one click away.
- Keep every `Co-authored-by:` trailer from the branch commits, after a blank line at the end. Add none for Claude.
- A Renovate PR needs no body: its title names the group and the PR lists the versions. Add one only when the merge needed more than the bump, such as a code fix or a skills sync.

Read the material first: `gh pr view <n> --json title,body,commits,headRefOid` and `gh pr diff <n>`. Write from the diff and the PR's intent; commit messages and the description are hints, not a source to copy.

### Example

Not this (GitHub's default for this repo pastes every branch commit):

```
feat: Block hover outside an open menu or select (#12)

* feat: block hover outside an open menu or select

While a Menu or Select is open ...

* feat: keep a menu or select trigger lit while its sheet is open

A Menu or Select sheet only dims ...
```

This:

```
feat: Block hover outside an open menu or select (#12)

While a Menu or Select is open beside its trigger, the rest of the page takes no pointer, as in shadcn: only the popup and its trigger stay live, and scrolling keeps ui-sdk's default. When a Menu or Select opens as a sheet instead, the page only dims, without blur, and the trigger stays lit to show what the sheet belongs to. Popover, Dialog and Drawer behave as before.
```

### Doing the merge

1. Check the head branch's name: `gh pr view <n> --json headRefName`. If it breaks "Branch names", don't merge. Tell the user, and let them choose: a new PR from a properly named branch, with the old one closed, or merging this one as it is.
2. Show the user the subject and body you intend to use, unless they already approved this exact message.
3. Merge with the message and author email set explicitly, pinned to the head you read, so a late push can't slip in unreviewed:

   ```bash
   gh pr merge <n> --squash --match-head-commit <headRefOid> --author-email "$(git config user.email)" --subject "<subject>" --body-file <file>
   ```

   Write the body to a file in the scratchpad: it keeps quotes and backticks intact. Without `--author-email`, GitHub may author the squash commit with the account's primary email, which is not the one used for commits.
4. Don't pass `--delete-branch` and don't delete the local branch or worktree unless the user asks for that deletion.
5. Report the merge commit: `gh pr view <n> --json mergeCommit --jq .mergeCommit.oid`, then `git log -1 <oid>` to show the message as it landed.
