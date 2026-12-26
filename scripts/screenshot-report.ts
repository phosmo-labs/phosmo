// Reads what `screenshots:compare` found, for CI: pictures that changed or are
// new don't fail it, since most of those changes are wanted and someone only
// has to look. CI lists them in a comment on the pull request. Anything else that went wrong, such as a scene that doesn't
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
const list = changed.join("; ");
const output = process.env.GITHUB_OUTPUT;
console.log(
  output
    ? `::warning title=${count} from the base::${list}. The images are in this run's "screenshots" artifact.`
    : `${count}: ${list}`,
);
// The workflow puts the list in a comment on the pull request.
if (output) await Bun.write(output, `${await Bun.file(output).text()}changed=${list}\n`);
