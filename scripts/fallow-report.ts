// Writes a fallow report to .fallow/report.md for the PR description: what this
// branch changed, then the state of the whole repo. Findings are notes, not a
// gate, so this exits 0 whatever fallow finds; it fails only when fallow itself
// can't run.
//
//   vp run fallow:report                  compare with the merge base of origin/main
//   vp run fallow:report -- --base <ref>  compare with another ref (a stacked PR's base)

const root = `${import.meta.dir}/..`;
const out = `${root}/.fallow/report.md`;
const fallow = `${root}/node_modules/.bin/fallow`;
// No daily release check: the version is pinned.
const env = { ...process.env, FALLOW_UPDATE_CHECK: "off" };

const git = (...args: string[]) => {
  const result = Bun.spawnSync(["git", ...args], { cwd: root });
  if (result.exitCode !== 0)
    throw new Error(`git ${args.join(" ")}: ${result.stderr.toString().trim()}`);
  return result.stdout.toString().trim();
};

// Exit 0 means no findings and 1 means findings: both are a finished analysis.
// Anything higher is a config, setup or runtime error, and null means a signal
// killed fallow before it finished.
const run = (...args: string[]) => {
  const result = Bun.spawnSync([fallow, ...args, "--format", "markdown", "--quiet"], {
    cwd: root,
    env,
    stderr: "inherit",
  });
  if (result.exitCode === null) {
    console.error(`fallow ${args.join(" ")} was killed by signal ${result.signalCode}.`);
    process.exit(1);
  }
  if (result.exitCode > 1) {
    console.error(`fallow ${args.join(" ")} failed with exit code ${result.exitCode}.`);
    process.exit(result.exitCode);
  }
  return (
    result.stdout
      .toString()
      // fallow's note on which gate set exit 1; this report gates nothing.
      .replace(/^\[X\] Exit code 1:.*$/m, "")
      .trim()
  );
};

const flag = process.argv.indexOf("--base");
const baseRef = flag === -1 ? "origin/main" : process.argv[flag + 1];
if (!baseRef) throw new Error("--base needs a git ref");
const base = git("merge-base", "HEAD", baseRef);
const head = git("rev-parse", "--short", "HEAD");
const branch = git("rev-parse", "--abbrev-ref", "HEAD");
// The first line; later ones are the binary's signature check.
const version = Bun.spawnSync([fallow, "--version"], { env })
  .stdout.toString()
  .split("\n")[0]!
  .trim();

const branchSection = run("review", "--brief", "--base", base) || "Nothing to report.";
const repoSection = run() || "Nothing to report.";

const report = `# Fallow report

\`${branch}\` at \`${head}\`, compared with \`${baseRef}\` (merge base \`${base.slice(0, 7)}\`), ${version}.
Findings are notes, not blockers: see "Fallow" in AGENTS.md.

# This branch

${branchSection}

# Whole repo

${repoSection}
`;

await Bun.write(out, report);
console.log(branchSection);
console.log(`\nFull report: .fallow/report.md`);
