import { readFileSync } from "node:fs";
import { readCitationGroups, readFindings, readLineRanges, readPreviousFindingOutcomes } from "./report-format.mjs";

function citationsFor(evidence) {
  return readCitationGroups(evidence).flatMap(({ file, positions }) =>
    readLineRanges(positions).map((range) => ({ path: file.replaceAll("\\", "/"), ...range })));
}

const [, , reportPath = "HANDOFF.md", ...extra] = process.argv;
try {
  if (extra.length) throw new Error("Usage: node export-report.mjs [report-path]");
  const report = readFileSync(reportPath, "utf8");
  const findings = readFindings(report).map(({ finding, ...entry }) => ({
    ...entry, description: finding, citations: citationsFor(entry.evidence),
  }));
  const previousFindingOutcomes = [...readPreviousFindingOutcomes(report)].map(([id, outcome]) => ({
    id, ...outcome, citations: citationsFor(outcome.evidence),
  }));
  console.log(JSON.stringify({ schemaVersion: 1, findings, previousFindingOutcomes }, null, 2));
} catch (error) {
  console.error("Could not export the report: " + error.message);
  process.exitCode = 1;
}
