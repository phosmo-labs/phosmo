// Copies the Solidity files the contracts use from their repos into
// contracts/lib, unchanged, at the commits in contracts/lib/sources.json. Each
// source lists the files to start from; the ones they import come along.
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
  /** The release the commit belongs to, for people; the commit decides. */
  tag: string | null;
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
    Object.entries(sources).map(async ([name, { repo, commit }]) => {
      // A branch or a tag can move, and then the copies would too.
      if (!/^[0-9a-f]{40}$/.test(commit)) throw new Error(`${name}: ${commit} isn't a full commit`);
      const response = await fetch(`https://codeload.github.com/${repo}/tar.gz/${commit}`);
      if (!response.ok) throw new Error(`${repo}@${commit}: HTTP ${response.status}`);
      const archive = `${temp}/${name}.tar.gz`;
      await Bun.write(archive, response);
      await Bun.$`mkdir ${temp}/${name} && tar -xzf ${archive} -C ${temp}/${name} --strip-components 1`;
    }),
  );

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
