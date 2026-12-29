// Checks the licence map in LICENSING.md against the files:
// - every package.json has a `license` field: MIT inside an MIT folder, BUSL-1.1 elsewhere;
// - every MIT folder that exists has its own LICENSE.txt;
// - every Solidity file outside contracts/lib/ starts with an SPDX header, MIT under contracts/;
// - every file our contracts import, directly or not, is MIT too. Some libraries say MIT
//   themselves but import files that aren't.
//
//   vp run licenses:check

import { dirname, join } from "node:path";

// Keep in step with the table in LICENSING.md. Add the claims portal here when it exists.
const mitFolders = ["contracts", "packages/score", "packages/abi"];

const root = `${import.meta.dir}/..`;
const vendored = (path: string) =>
  path.startsWith("contracts/lib/") || path.includes("node_modules/");
const inMit = (path: string) => mitFolders.find((dir) => path.startsWith(`${dir}/`));

// Tracked and new (not ignored) files, so a package added in this change is checked too.
const listed = Bun.spawnSync(["git", "ls-files", "--cached", "--others", "--exclude-standard"], {
  cwd: root,
});
// Without the list there is nothing to check, and that would pass.
if (listed.exitCode !== 0) {
  console.error(`git ls-files failed: ${listed.stderr.toString().trim()}`);
  process.exit(1);
}
const files: string[] = [];
for (const path of listed.stdout.toString().split("\n")) {
  // A file deleted but not yet staged is still listed; skip it.
  if (path && !vendored(path) && (await Bun.file(`${root}/${path}`).exists())) files.push(path);
}

const problems: string[] = [];

for (const path of files.filter((p) => p === "package.json" || p.endsWith("/package.json"))) {
  const { license } = await Bun.file(`${root}/${path}`).json();
  const expected = inMit(path) ? "MIT" : "BUSL-1.1";
  if (license !== expected)
    problems.push(`${path}: "license" is ${JSON.stringify(license)}, expected "${expected}"`);
}

for (const dir of mitFolders) {
  const exists = files.some((path) => path.startsWith(`${dir}/`));
  if (exists && !(await Bun.file(`${root}/${dir}/LICENSE.txt`).exists()))
    problems.push(`${dir}/: no LICENSE.txt`);
}

for (const path of files.filter((p) => p.endsWith(".sol"))) {
  const first = (await Bun.file(`${root}/${path}`).text()).trimStart().split("\n", 1)[0].trim();
  const spdx = first.match(/^\/\/ SPDX-License-Identifier: (\S+)/)?.[1];
  if (!spdx) problems.push(`${path}: first line is not an SPDX-License-Identifier comment`);
  else if (path.startsWith("contracts/") && spdx !== "MIT")
    problems.push(`${path}: SPDX is ${spdx}, expected MIT`);
}

// Follows the imports from contracts/src. Tests and scripts aren't deployed, so they may use more.
const foundry = Bun.file(`${root}/contracts/foundry.toml`);
if (await foundry.exists()) {
  const config = Bun.TOML.parse(await foundry.text()) as {
    profile: { default: { remappings: string[] } };
  };
  const remappings = config.profile.default.remappings.map((line) => line.split("="));
  const seen = new Set<string>();
  const queue = files.filter((path) => /^contracts\/src\/.+\.sol$/.test(path));
  for (const path of queue) {
    if (seen.has(path)) continue;
    seen.add(path);
    const file = Bun.file(`${root}/${path}`);
    if (!(await file.exists())) {
      problems.push(`${path}: imported by a contract, but missing`);
      continue;
    }
    const text = await file.text();
    const spdx = text.match(/SPDX-License-Identifier: (.+)/)?.[1].trim();
    if (vendored(path) && spdx !== "MIT")
      problems.push(`${path}: SPDX is ${spdx}, but our contracts import it, so it must be MIT`);
    for (const [, target] of text.matchAll(/^\s*import\s[^;]*?["']([^"']+)["']/gm)) {
      const [prefix, folder] = remappings.find(([from]) => target.startsWith(from)) ?? ["", ""];
      queue.push(
        target.startsWith(".")
          ? join(dirname(path), target)
          : join("contracts", folder, target.slice(prefix.length)),
      );
    }
  }
}

if (problems.length) {
  console.error(problems.join("\n"));
  console.error("See LICENSING.md for which licence applies where.");
  process.exit(1);
}
console.log(`Licences OK: ${files.length} files checked.`);
