// Copies the Solidity files the contracts use from their repos into
// contracts/lib, unchanged, at the releases in contracts/lib/sources.json. Each
// source lists the files to start from; the ones they import come along. A
// release whose tag doesn't point to the commit written beside it is an error.
//
//   vp run contracts:libs           write the copies
//   vp run contracts:libs --check   exit 1 if a copy is missing, edited or extra
//
// Copies, not git submodules: git won't remove a worktree that has a
// checked-out submodule (docs/design/contracts.md).

import { mkdtemp, realpath, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, normalize } from "node:path";

type Source = {
  repo: string;
  /** The release. Its tag has to point to `commit`. */
  tag?: string;
  /**
   * Instead of a tag: where another source keeps this repo as a submodule, like
   * "v4-core/lib/solmate". That source's release has to use `commit`.
   */
  submodule?: string;
  commit: string;
  /** Licence files, copied beside the code. */
  licences: string[];
  files: string[];
};

const lib = `${import.meta.dir}/../contracts/lib`;
const sources: Record<string, Source> = await Bun.file(`${lib}/sources.json`).json();
const check = process.argv.includes("--check");

/** What contracts/lib must hold: path in lib, and its text. */
const wanted = new Map<string, string>();

const temp = await realpath(await mkdtemp(join(tmpdir(), "contract-libs-")));
try {
  await Promise.all(
    Object.entries(sources).map(async ([name, { repo, tag, submodule, commit }]) => {
      // A branch or a tag can move, and then the copies would too.
      if (!/^[0-9a-f]{40}$/.test(commit)) throw new Error(`${name}: ${commit} isn't a full commit`);
      if (!tag === !submodule) throw new Error(`${name}: needs either a tag or a submodule`);
      const git = `${temp}/${name}.git`;
      await Bun.$`git init --quiet --bare ${git}`;
      const ref = tag ? `refs/tags/${tag}` : commit;
      const fetched =
        await Bun.$`git -C ${git} fetch --quiet --depth 1 https://github.com/${repo}.git ${ref}`
          // A repo that doesn't exist fails, instead of asking for a password.
          .env({ ...process.env, GIT_TERMINAL_PROMPT: "0" })
          .nothrow()
          .quiet();
      if (fetched.exitCode)
        throw new Error(`${name}: ${repo} ${ref}: ${fetched.stderr.toString().trim()}`);
      // An annotated tag has an ID of its own; ^{commit} is what it points to.
      const found = (await Bun.$`git -C ${git} rev-parse FETCH_HEAD^{commit}`.text()).trim();
      if (found !== commit) throw new Error(`${name}: ${ref} is ${found}, not ${commit}`);
      await Bun.$`mkdir ${temp}/${name} && git -C ${git} archive ${commit} | tar -xf - -C ${temp}/${name}`;
    }),
  );

  for (const [name, { submodule, commit }] of Object.entries(sources)) {
    if (!submodule) continue;
    const [parent = "", ...path] = submodule.split("/");
    const { commit: release } = sources[parent] ?? {};
    if (!release) throw new Error(`${name}: ${parent}, from ${submodule}, isn't in sources.json`);
    const entry =
      await Bun.$`git -C ${temp}/${parent}.git ls-tree ${release} ${path.join("/")}`.text();
    if (!entry.startsWith(`160000 commit ${commit}\t`))
      throw new Error(`${name}: ${submodule} is ${entry.trim() || "missing"}, not ${commit}`);
  }

  /** Adds a file and everything it imports. `path` starts with the source's name. */
  async function add(path: string, from: string): Promise<void> {
    if (wanted.has(path)) return;
    const file = Bun.file(`${temp}/${path}`);
    if (!(await file.exists())) throw new Error(`${path}, from ${from}: no such file`);
    // A link, or a path with "..", could bring in a file from this computer.
    if ((await realpath(`${temp}/${path}`)) !== `${temp}/${path}`)
      throw new Error(`${path}, from ${from}: not a plain file in the download`);
    const text = await file.text();
    wanted.set(path, text);
    if (!path.endsWith(".sol")) return;
    for (const [, target] of text.matchAll(/^\s*import\s[^;]*?["']([^"']+)["']/gm)) {
      // Relative, or by name, like "solmate/src/auth/Owned.sol".
      await add(normalize(target.startsWith(".") ? join(dirname(path), target) : target), path);
    }
  }
  for (const [name, { files, licences }] of Object.entries(sources)) {
    for (const file of [...licences, ...files]) await add(`${name}/${file}`, "sources.json");
  }
} finally {
  await rm(temp, { recursive: true });
}

const problems: string[] = [];
const extra = new Set(await Array.fromAsync(new Bun.Glob("**").scan({ cwd: lib, dot: true })));
extra.delete("sources.json");
for (const [path, text] of wanted) {
  extra.delete(path);
  const copy = Bun.file(`${lib}/${path}`);
  if ((await copy.exists()) && (await copy.text()) === text) continue;
  if (check) problems.push(`${path}: ${(await copy.exists()) ? "edited" : "missing"}`);
  else await Bun.write(copy, text);
}
for (const path of extra) {
  if (check) problems.push(`${path}: not in sources.json, nor imported from it`);
  else await rm(`${lib}/${path}`);
}

if (problems.length) {
  console.error(problems.join("\n"));
  console.error("Run `vp run contracts:libs` to restore contracts/lib.");
  process.exit(1);
}
console.log(
  `contracts/lib ${check ? "matches" : "written from"} its sources: ${wanted.size} files.`,
);
