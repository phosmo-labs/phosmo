// Copies the agent skills that ship inside the pinned Solid packages into
// .claude/skills, so agents get the docs that match the installed versions.
//
//   vp run skills:sync           write the copies
//   vp run skills:sync --check   exit 1 if a copy is missing or stale
//
// Re-run after upgrading any package listed below. The copies are generated:
// edit nothing inside .claude/skills/<name> for these skills.

const root = `${import.meta.dir}/..`;
// Bun installs per package, so resolve the packages from the app that depends on them.
const from = `${root}/apps/web/node_modules`;
const to = `${root}/.claude/skills`;
const packages = ["solid-js", "@solidjs/web", "@solidjs/diagnostics"];

const check = process.argv.includes("--check");
let stale = 0;

for (const pkg of packages) {
  const dir = `${from}/${pkg}`;
  const { version } = await Bun.file(`${dir}/package.json`).json();
  for await (const path of new Bun.Glob("*/SKILL.md").scan({ cwd: `${dir}/skills` })) {
    const name = path.slice(0, path.indexOf("/"));
    const source = await Bun.file(`${dir}/skills/${path}`).text();
    const note = `<!-- Synced from ${pkg}@${version} by scripts/sync-skills.ts (vp run skills:sync). Do not edit. -->`;
    // Keep the frontmatter first so the skill still loads; put the note right after it.
    const end = source.indexOf("\n---\n", 4) + 5;
    const copy = `${source.slice(0, end)}\n${note}\n${source.slice(end)}`;
    const target = Bun.file(`${to}/${path}`);
    if ((await target.exists()) && (await target.text()) === copy) continue;
    if (check) {
      console.error(`stale: .claude/skills/${name} (expected ${pkg}@${version})`);
      stale++;
      continue;
    }
    await Bun.write(target, copy); // creates missing directories
    console.log(`synced: .claude/skills/${name} from ${pkg}@${version}`);
  }
}

if (stale > 0) {
  console.error("Run `vp run skills:sync` and commit the result.");
  process.exit(1);
}
