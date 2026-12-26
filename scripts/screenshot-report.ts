// Reads what `screenshots:compare` found, for CI: pictures that changed or are
// new become a warning, since most of those changes are wanted and someone only
// has to look. Anything else that went wrong, such as a scene that doesn't
// render, still fails.
//
//   vp run screenshots:report   after vp run @phosmo/web#screenshots:compare

type Report = {
  testResults: {
    message?: string;
    assertionResults: { title: string; status: string; failureMessages?: string[] }[];
  }[];
};

const report: Report = await Bun.file(
  `${import.meta.dir}/../apps/web/.vitest/screenshots.json`,
).json();

const changed: string[] = [];
const broken: string[] = [];
for (const file of report.testResults) {
  // The file itself didn't run, so it has no failed tests to list.
  if (file.message) broken.push(file.message);
  for (const test of file.assertionResults) {
    if (test.status !== "failed") continue;
    const messages = test.failureMessages ?? [];
    const has = (text: string) => messages.length === 1 && messages[0]!.includes(text);
    if (has("Screenshot does not match the stored reference")) changed.push(test.title);
    else if (has("No existing reference screenshot found")) changed.push(`${test.title} (new)`);
    else broken.push([test.title, ...messages].join("\n"));
  }
}

if (broken.length > 0 || changed.length === 0) {
  console.error(broken.join("\n\n") || "The comparison failed, but no test says why.");
  process.exit(1);
}

const count =
  changed.length === 1 ? "1 screenshot differs" : `${changed.length} screenshots differ`;
const { GITHUB_OUTPUT, GITHUB_STEP_SUMMARY } = process.env;
console.log(
  GITHUB_OUTPUT
    ? `::warning title=${count} from the base::${changed.join("; ")}. The images are in this run's "screenshots" artifact.`
    : `${count}: ${changed.join("; ")}`,
);
const append = async (path: string | undefined, text: string) => {
  if (path) await Bun.write(path, `${await Bun.file(path).text()}${text}\n`);
};
await append(GITHUB_OUTPUT, "changed=true");
await append(
  GITHUB_STEP_SUMMARY,
  `### ${count} from the base\n\n${changed.map((name) => `- ${name}`).join("\n")}\n\nLook at the images in the **screenshots** artifact below. If the change is wanted, there is nothing to update.`,
);
