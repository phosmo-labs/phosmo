// Copies the agent skills that ship inside pinned packages into .claude/skills,
// so agents get the docs that match the installed versions. A skill is a whole
// folder (SKILL.md plus any references), copied file by file.
//
//   vp run skills:sync           write the copies
//   vp run skills:sync --check   exit 1 if a copy is missing, stale or has extra files
//
// Re-run after upgrading any package listed below. The copies are generated:
// edit nothing inside .claude/skills/<name> for these skills.

const root = `${import.meta.dir}/..`;
// Bun installs per package, so resolve the packages from the app that depends on them.
const from = `${root}/apps/web/node_modules`;
const to = `${root}/.claude/skills`;
const packages = ["solid-js", "@solidjs/web", "@solidjs/diagnostics", "@ui-sdk/core"];

const check = process.argv.includes("--check");
let stale = 0;

const report = (message: string) => {
  console.error(message);
  stale++;
};

for (const pkg of packages) {
  const dir = `${from}/${pkg}`;
  const { version } = await Bun.file(`${dir}/package.json`).json();
  for await (const skillFile of new Bun.Glob("*/SKILL.md").scan({ cwd: `${dir}/skills` })) {
    const name = skillFile.slice(0, skillFile.indexOf("/"));
    const source = `${dir}/skills/${name}`;
    const target = `${to}/${name}`;
    const expected = new Set<string>();

    for await (const file of new Bun.Glob("**/*").scan({ cwd: source })) {
      expected.add(file);
      let copy = await Bun.file(`${source}/${file}`).text();
      if (file === "SKILL.md") {
        const note = `<!-- Synced from ${pkg}@${version} by scripts/sync-skills.ts (vp run skills:sync). Do not edit. -->`;
        // Keep the frontmatter first so the skill still loads; put the note right after it.
        const end = copy.indexOf("\n---\n", 4) + 5;
        copy = `${copy.slice(0, end)}\n${note}\n${copy.slice(end)}`;
      }
      const out = Bun.file(`${target}/${file}`);
      if ((await out.exists()) && (await out.text()) === copy) continue;
      if (check) {
        report(`stale: .claude/skills/${name}/${file} (expected ${pkg}@${version})`);
        continue;
      }
      await Bun.write(out, copy); // creates missing directories
      console.log(`synced: .claude/skills/${name}/${file} from ${pkg}@${version}`);
    }

    // Files the package no longer ships.
    for await (const file of new Bun.Glob("**/*").scan({ cwd: target })) {
      if (expected.has(file)) continue;
      if (check) {
        report(`extra: .claude/skills/${name}/${file} (not in ${pkg}@${version})`);
        continue;
      }
      await Bun.file(`${target}/${file}`).delete();
      console.log(`removed: .claude/skills/${name}/${file}`);
    }
  }
}

if (stale > 0) {
  console.error("Run `vp run skills:sync` and commit the result.");
  process.exit(1);
}
