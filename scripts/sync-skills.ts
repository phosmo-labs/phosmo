// Copies the agent skills that ship inside pinned packages into .claude/skills,
// so agents get the docs that match the installed versions. A skill is a whole
// folder (SKILL.md plus any references), copied file by file, unless its source
// below narrows it with `files` or edits it with `rewrite`.
//
//   vp run skills:sync           write the copies
//   vp run skills:sync --check   exit 1 if a copy is missing, stale or has extra files
//
// Re-run after upgrading any package listed below. The copies are generated:
// edit nothing inside .claude/skills/<name> for these skills. `vp run ready`
// doesn't check them, so they may lag a dependency update until the next sync.
// renovate.json lists the same packages, so their updates never automerge:
// keep both lists in step.

const root = `${import.meta.dir}/..`;
const to = `${root}/.claude/skills`;

type Source = {
  pkg: string;
  // node_modules folder to resolve the package from. Bun installs per package,
  // so resolve each package from the workspace that depends on it.
  from: string;
  // Copy only these skills (folder names under <pkg>/skills); default all.
  skills?: string[];
  // Copy only these files of each skill; default the whole folder.
  files?: string[];
  // Edits to SKILL.md. Each `find` must match, so an upstream change fails the
  // sync loudly instead of leaving a stale instruction in the copy.
  rewrite?: { find: string | RegExp; replace: string }[];
};

// The modern-web-guidance CLI reads its guides from the installed package, so the
// skill needs only SKILL.md, with `npx …@latest` swapped for the pinned binary:
// devEngines pins Bun, so npx is unavailable, and `@latest` would bypass the pin.
const mwgUsage = `## Running the CLI in Phosmo

- \`modern-web-guidance\` is a pinned root dev dependency. Run it as \`vp exec modern-web-guidance …\` from anywhere in the repo, never through a download-on-demand runner: that skips the pinned version and is blocked here. It works offline: the guides ship inside the package.
- The project's Baseline target and opt-ins live in \`.mwgrc\` at the repo root. Never edit it or run a \`set-*\` command yourself. When a gated guide tells the user to run \`modern-web-guidance@latest set-…\`, give them \`vp exec modern-web-guidance set-…\` instead.
- The **Browser support** policy in \`apps/web/AGENTS.md\` decides when a newer feature is worth using; the guides decide how to use it.

`;

// The fallow skill is ~470 KB with its references, so copy only SKILL.md and point
// its reference links at the installed package. Its install and onboarding
// sections assume a fresh project; Phosmo's setup and policy replace them.
const fallowReferences = "../../../node_modules/fallow/skills/fallow/references/";
const fallowSetup = `## Prerequisites

Fallow is set up in Phosmo: a pinned root dev dependency, configured in \`.fallowrc.jsonc\`. Run it as \`vp exec fallow …\` from the repo root; never install it globally or through a download-on-demand runner. The reference files this skill links to live in \`node_modules/fallow/skills/fallow/references/\`.

`;
const fallowPolicy = `## Phosmo policy

- Findings are notes, not a gate. Don't fix them unless the user asks, or the finding is in code this change wrote and the fix is small and clearly in scope. Never run \`fallow fix\` without the user's go-ahead.
- Before a PR, run \`vp run fallow:report\` and add its summary to the PR description (see "Fallow" in \`AGENTS.md\`).
- Setup is done: don't offer or run \`fallow init\`, \`fallow setup\`, hooks, Impact, telemetry or Fallow Cloud.
- Type-aware analysis isn't set up: skip \`--type-aware\` and the commands that need it, and don't install \`fallow-type-aware\`. For who uses a symbol, run \`fallow dead-code --trace <file>:<export>\`.
- A false positive gets a config entry with a reason in \`.fallowrc.jsonc\`, or an inline \`// fallow-ignore-next-line <type> -- <reason>\`. Suggest it; don't silence findings to make the report shorter.

`;

const sources: Source[] = [
  ...["solid-js", "@solidjs/web", "@solidjs/diagnostics", "@ui-sdk/core"].map((pkg) => ({
    pkg,
    from: `${root}/apps/web/node_modules`,
  })),
  {
    pkg: "modern-web-guidance",
    from: `${root}/node_modules`,
    skills: ["modern-web-guidance"],
    files: ["SKILL.md"],
    rewrite: [
      { find: /npx -y modern-web-guidance@latest/g, replace: "vp exec modern-web-guidance" },
      { find: "directly with `npx`", replace: "through `vp exec`" },
      { find: /## Using npx \/ pnpx\n[\s\S]*?\n(?=## )/, replace: mwgUsage },
    ],
  },
  {
    pkg: "fallow",
    from: `${root}/node_modules`,
    skills: ["fallow"],
    files: ["SKILL.md"],
    rewrite: [
      { find: /\]\(references\//g, replace: `](${fallowReferences}` },
      { find: /## Prerequisites\n[\s\S]*?\n(?=## )/, replace: fallowSetup },
      { find: /## Onboarding And Insight\n[\s\S]*?\n(?=## )/, replace: fallowPolicy },
      // fallow-setup is not synced: the setup lives in .fallowrc.jsonc and AGENTS.md.
      { find: /\nTo set up or modernize [^\n]*`fallow-setup` skill\.\n/, replace: "\n" },
    ],
  },
];

const check = process.argv.includes("--check");
let stale = 0;

const report = (message: string) => {
  console.error(message);
  stale++;
};

// Line endings alone are no change: with core.autocrlf, Git checks copies out as CRLF.
const lf = (text: string) => text.replaceAll("\r\n", "\n");

const rewriteSkill = (text: string, { pkg, rewrite = [] }: Source) => {
  for (const { find, replace } of rewrite) {
    const found =
      typeof find === "string" ? text.includes(find) : new RegExp(find.source).test(text);
    if (!found) {
      throw new Error(
        `${pkg}: SKILL.md no longer matches ${find}; update its rewrite in scripts/sync-skills.ts`,
      );
    }
    text = text.replace(find, replace);
  }
  if (rewrite.length > 0 && /\bnpx\b/.test(text)) {
    throw new Error(
      `${pkg}: SKILL.md still mentions npx after its rewrite; update scripts/sync-skills.ts`,
    );
  }
  return text;
};

for (const source of sources) {
  const { pkg } = source;
  const dir = `${source.from}/${pkg}`;
  const { version } = await Bun.file(`${dir}/package.json`).json();
  for await (const skillFile of new Bun.Glob("*/SKILL.md").scan({ cwd: `${dir}/skills` })) {
    const [name] = skillFile.split(/[\\/]/); // Bun.Glob returns backslashes on Windows
    if (source.skills && !source.skills.includes(name)) continue;
    const skillDir = `${dir}/skills/${name}`;
    const target = `${to}/${name}`;
    const expected = new Set<string>();

    for await (const file of new Bun.Glob("**/*").scan({ cwd: skillDir })) {
      if (source.files && !source.files.includes(file)) continue;
      expected.add(file);
      let copy = await Bun.file(`${skillDir}/${file}`).text();
      if (file === "SKILL.md") {
        copy = rewriteSkill(copy, source);
        const note = `<!-- Synced from ${pkg}@${version} by scripts/sync-skills.ts (vp run skills:sync). Do not edit. -->`;
        // Keep the frontmatter first so the skill still loads; put the note right after it.
        const end = copy.indexOf("\n---\n", 4) + 5;
        copy = `${copy.slice(0, end)}\n${note}\n${copy.slice(end)}`;
      }
      const out = Bun.file(`${target}/${file}`);
      if ((await out.exists()) && lf(await out.text()) === lf(copy)) continue;
      if (check) {
        report(`stale: .claude/skills/${name}/${file} (expected ${pkg}@${version})`);
        continue;
      }
      await Bun.write(out, copy); // creates missing directories
      console.log(`synced: .claude/skills/${name}/${file} from ${pkg}@${version}`);
    }

    // Files the package no longer ships, or that this source no longer copies.
    for await (const file of new Bun.Glob("**/*").scan({ cwd: target })) {
      if (expected.has(file)) continue;
      if (check) {
        report(`extra: .claude/skills/${name}/${file} (not copied from ${pkg}@${version})`);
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
