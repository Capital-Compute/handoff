import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const scripts = new URL("../skills/handoff/scripts/", import.meta.url);
const heading = "## Technical findings (for engineers)\n\n";
const columns = "| Severity | Component | Finding and impact | Evidence | Fix | How to verify |\n";
const report = (rows, additional = "") => heading + "| ID " + columns +
  "| --- | --- | --- | --- | --- | --- | --- |\n" + rows.join("\n") + "\n\n" + additional;
const finding = (id, { severity = "High", evidence = "`source.mjs:1`", verify = "Run the regression test." } = {}) =>
  "| " + id + " | " + severity + " | CLI | A documented operation fails. | " + evidence +
  " | Correct the error path. | " + verify + " |";
const outcomes = (rows) => "## Changes since previous review\n\n" +
  "| Previous ID | Status | Evidence |\n| --- | --- | --- |\n" + rows.join("\n") + "\n";

function run(script, reports, args) {
  const root = mkdtempSync(join(tmpdir(), "handoff-report-tools-"));
  writeFileSync(join(root, "source.mjs"), "first\nsecond\n");
  for (const [file, content] of Object.entries(reports)) writeFileSync(join(root, file), content);
  return spawnSync(process.execPath, [fileURLToPath(new URL(script, scripts)), ...args], {
    cwd: root, encoding: "utf8",
  });
}

test("validates ID-based and earlier reports, with line lists and absence evidence", () => {
  const current = report([
    finding("cli-export", { evidence: "`source.mjs:1-2,2`" }),
    finding("cli-test-coverage", { evidence: "Searched the root for the regression test." }),
  ]);
  const legacy = heading + columns + "| --- | --- | --- | --- | --- | --- |\n" +
    "| High | CLI | A documented operation fails. | `source.mjs:2` | Correct it. | Run the test. |\n";
  const empty = heading + "No findings were confirmed in the reviewed scope.";
  const emptyWithPlaceholder = report(["| none | n/a | n/a | No findings confirmed | n/a | n/a | n/a |"],
    "No findings were confirmed in the reviewed scope.");
  for (const markdown of [current, legacy, empty, emptyWithPlaceholder]) {
    const result = run("validate-report.mjs", { "HANDOFF.md": markdown }, []);
    assert.equal(result.status, 0, result.stderr);
  }
});

test("validator rejects invalid citations, missing verification, and duplicate IDs", () => {
  for (const [markdown, issue] of [
    [report([finding("cli-export", { evidence: "`source.mjs:3`" })]), /line or range is invalid/],
    [report([finding("cli-export", { evidence: "`missing.mjs:1`" })]), /source file was not found/],
    [report([finding("cli-export", { evidence: "`../outside.mjs:1`" })]), /leaves the repository/],
    [report([finding("cli-export", { verify: "TBD" })]), /needs a verification step/],
    [report([finding("cli-export"), finding("cli-export")]), /Duplicate finding ID/],
  ]) {
    const result = run("validate-report.mjs", { "HANDOFF.md": markdown }, []);
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stderr, issue);
  }
});

test("compares new, still-open, resolved, and unverified issues by ID", () => {
  const previous = report([
    finding("cli-existing"), finding("cli-fixed"), finding("cli-skipped"), finding("cli-unmentioned"),
  ]);
  const current = report([
    finding("cli-existing", { severity: "Medium", evidence: "`source.mjs:2`" }), finding("cli-new"),
  ], outcomes([
    "| cli-fixed | Resolved | Retested the command successfully. |",
    "| cli-skipped | Not rechecked | Outside this review's scope. |",
  ]));
  const result = run("compare-reports.mjs", { "before.md": previous, "after.md": current }, ["before.md", "after.md"]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /New \(1\)[\s\S]+cli-new/);
  assert.match(result.stdout, /Still open \(1\)[\s\S]+cli-existing` \(High → Medium\)/);
  assert.match(result.stdout, /Resolved \(1\)[\s\S]+cli-fixed[\s\S]+Retested/);
  assert.match(result.stdout, /Not rechecked \(2\)[\s\S]+cli-skipped[\s\S]+cli-unmentioned/);
});

test("comparison rejects a resolution for a finding still open or absent from the baseline", () => {
  for (const id of ["cli-existing", "cli-unrelated"]) {
    const previous = report([finding("cli-existing")]);
    const current = report([finding("cli-existing")], outcomes(["| " + id + " | Resolved | Checked. |"]));
    const result = run("compare-reports.mjs", { "before.md": previous, "after.md": current }, ["before.md", "after.md"]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /previous finding absent from the current findings table/);
  }
});

test("comparison asks for a new baseline when legacy findings lack IDs", () => {
  const legacy = heading + columns + "| --- | --- | --- | --- | --- | --- |\n" +
    "| High | CLI | The command fails. | `source.mjs:1` | Fix it. | Run a test. |\n";
  const result = run("compare-reports.mjs",
    { "before.md": legacy, "after.md": report([finding("cli-export")]) }, ["before.md", "after.md"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Previous report has findings without IDs/);
});

test("JSON export preserves finding IDs, source ranges, and prior outcomes", () => {
  const markdown = report([
    finding("cli-export", { evidence: "`src\\output.mjs:2-4,7`" }),
    finding("cli-tests-missing", { evidence: "No tests found in the reviewed root." }),
  ], outcomes(["| cli-old | Resolved | Rechecked `source.mjs:2`. |"]));
  const result = run("export-report.mjs", { "HANDOFF.md": markdown }, []);
  assert.equal(result.status, 0, result.stderr);
  const data = JSON.parse(result.stdout);
  assert.equal(data.schemaVersion, 1);
  assert.equal(data.findings[0].id, "cli-export");
  assert.equal(data.findings[0].description, "A documented operation fails.");
  assert.deepEqual(data.findings[0].citations, [
    { path: "src/output.mjs", startLine: 2, endLine: 4 },
    { path: "src/output.mjs", startLine: 7, endLine: 7 },
  ]);
  assert.deepEqual(data.findings[1].citations, []);
  assert.deepEqual(data.previousFindingOutcomes, [{
    id: "cli-old", status: "resolved", evidence: "Rechecked `source.mjs:2`.",
    citations: [{ path: "source.mjs", startLine: 2, endLine: 2 }],
  }]);
});

test("JSON export reports an invalid range without returning partial JSON", () => {
  const result = run("export-report.mjs",
    { "HANDOFF.md": report([finding("cli-export", { evidence: "`source.mjs:4-2`" })]) }, []);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, "");
  assert.match(result.stderr, /line or range is invalid/);
});
