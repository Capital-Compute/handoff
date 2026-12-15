import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { fixtures } from "./audit-fixtures.mjs";
import { readFindings, readPreviousFindingOutcomes } from "../skills/handoff/scripts/report-format.mjs";

const plugin = resolve(fileURLToPath(new URL("../", import.meta.url)));
const validator = join(plugin, "skills", "handoff", "scripts", "validate-report.mjs");
const comparator = join(plugin, "skills", "handoff", "scripts", "compare-reports.mjs");
const requested = process.argv.slice(2);
const cases = [...new Set((requested.length ? requested : Object.keys(fixtures))
  .flatMap((name) => fixtures[name]?.previous ? [fixtures[name].previous, name] : [name]))];

if (cases.some((name) => !Object.hasOwn(fixtures, name))) {
  console.error("Unknown fixture. Choose from: " + Object.keys(fixtures).join(", "));
  process.exit(1);
}

function runPlugin(directory, previousPath, settingsPath) {
  const options = [
    "--model", "sonnet", "--output-format", "json", "--setting-sources", "project", "--strict-mcp-config",
    "--tools", "Read,Glob,Grep,Write,Edit,Skill,Bash", "--no-session-persistence",
  ];
  const allowed = ["Read", "Glob", "Grep", "Edit(HANDOFF.md)", "Skill(capital-compute-handoff:handoff)"];
  const prompt = "/capital-compute-handoff:handoff" + (previousPath
    ? " Compare this checkout to the prior report at `" + previousPath +
      "`. Save the new report as HANDOFF.md in this checkout."
    : "");
  const settings = { cwd: directory, encoding: "utf8", timeout: 240_000 };
  if (process.platform !== "win32") {
    return spawnSync("claude", ["-p", prompt, "--plugin-dir", plugin, "--settings", settingsPath,
      ...options, "--allowedTools", ...allowed], settings);
  }

  // Use CMD for Windows launchers and keep the paths and prompt in quoted environment variables.
  const command = [
    'claude -p "%HANDOFF_EVAL_PROMPT%" --plugin-dir "%HANDOFF_EVAL_PLUGIN%"',
    '--settings "%HANDOFF_EVAL_SETTINGS%"',
    ...options, "--allowedTools", ...allowed.map((permission) => '"' + permission + '"'),
  ].join(" ");
  return spawnSync(command, {
    ...settings, shell: true,
    env: { ...process.env, HANDOFF_EVAL_PROMPT: prompt, HANDOFF_EVAL_PLUGIN: plugin, HANDOFF_EVAL_SETTINGS: settingsPath },
  });
}

function observedBug(findings, { file, patterns }) {
  return findings.find(({ finding, evidence }) =>
    evidence.includes(file + ":") && patterns.some((pattern) => pattern.test(finding)));
}

const root = mkdtempSync(join(tmpdir(), "handoff-audit-evals-"));
const settingsPath = join(root, "runner-settings.json");
const shellValidator = validator.replaceAll("\\", "/");
writeFileSync(settingsPath, JSON.stringify({ permissions: { allow: [
  'Bash(node "' + shellValidator + '" "." "HANDOFF.md")',
  'Bash(node ' + shellValidator + ' . HANDOFF.md)',
] } }));
console.log("Reports and test logs: " + root);
const reports = new Map();
let failed = 0;

for (const name of cases) {
  try {
    const { files, bug, previous } = fixtures[name];
    const directory = join(root, name);
    for (const [file, source] of Object.entries(files)) {
      const path = join(directory, file);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, source);
    }
    const baseline = reports.get(previous);
    if (previous) assert.ok(baseline, "The previous report is required for the fixed-case comparison.");

    const started = performance.now();
    const result = runPlugin(directory, baseline?.path, settingsPath);
    const seconds = ((performance.now() - started) / 1000).toFixed(1);
    writeFileSync(join(root, name + ".json"), result.stdout ?? "");
    if (result.error) throw result.error;
    assert.equal(result.status, 0, result.stderr || result.stdout);
    const response = JSON.parse(result.stdout);
    assert.equal(response.is_error, false, response.result);

    const path = join(directory, "HANDOFF.md");
    const report = readFileSync(path, "utf8");
    const findings = readFindings(report);
    assert.ok(findings.every(({ id }) => id), "The report contains findings without IDs.");
    for (const [file, source] of Object.entries(files)) {
      assert.equal(readFileSync(join(directory, file), "utf8"), source, "The review changed " + file);
    }
    const validation = spawnSync(process.execPath, [validator, directory], { encoding: "utf8" });
    const invalidCitations = (validation.stderr.match(/^Citation /gm) ?? []).length;
    const matched = observedBug(findings, bug);
    console.log(JSON.stringify({
      fixture: name, seconds: Number(seconds), findings: findings.length,
      knownBugExpected: bug.expected, knownBugReported: Boolean(matched), invalidCitations,
    }));
    assert.equal(validation.status, 0, validation.stderr);
    assert.equal(Boolean(matched), bug.expected, "The report misclassified the targeted behavior.");

    if (baseline) {
      assert.equal(readFileSync(baseline.path, "utf8"), baseline.report, "The review changed the previous report.");
      const comparison = spawnSync(process.execPath, [comparator, baseline.path, path], { encoding: "utf8" });
      writeFileSync(join(root, name + "-comparison.md"), comparison.stdout);
      assert.equal(comparison.status, 0, comparison.stderr);
      const outcomes = readPreviousFindingOutcomes(report);
      assert.equal(outcomes.get(baseline.bugId)?.status, "resolved", "The corrected issue was not recorded as resolved.");
    }
    reports.set(name, { path, report, bugId: matched?.id });
  } catch (error) {
    console.error(name + ": " + error.message);
    failed++;
  }
}

if (failed) process.exitCode = 1;
