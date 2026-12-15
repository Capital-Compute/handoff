import { readFileSync } from "node:fs";
import { readFindings, readPreviousFindingOutcomes } from "./report-format.mjs";

function indexFindings(report, label) {
  const findings = readFindings(report);
  if (findings.some(({ id }) => !id)) {
    throw new Error(label + " report has findings without IDs. Use a report with finding IDs as the comparison baseline.");
  }
  return new Map(findings.map((finding) => [finding.id, finding]));
}

function printGroup(heading, entries) {
  console.log("## " + heading + " (" + entries.length + ")\n");
  for (const entry of entries) console.log("- " + entry);
  if (!entries.length) console.log("None.");
  console.log("");
}

const [, , previousPath, currentPath, ...extra] = process.argv;
try {
  if (!previousPath || !currentPath || extra.length) {
    throw new Error("Usage: node compare-reports.mjs <previous-report> <current-report>");
  }

  const previous = indexFindings(readFileSync(previousPath, "utf8"), "Previous");
  const currentReport = readFileSync(currentPath, "utf8");
  const current = indexFindings(currentReport, "Current");
  const outcomes = readPreviousFindingOutcomes(currentReport);
  for (const id of outcomes.keys()) {
    if (!previous.has(id) || current.has(id)) {
      throw new Error("Outcome for " + id + " must refer to a previous finding absent from the current findings table.");
    }
  }

  const added = [];
  const open = [];
  const resolved = [];
  const notRechecked = [];

  for (const [id, finding] of current) {
    const prior = previous.get(id);
    const severity = prior && prior.severity.toLowerCase() !== finding.severity.toLowerCase()
      ? prior.severity + " → " + finding.severity
      : finding.severity;
    const entry = "`" + id + "` (" + severity + ") — " + finding.component;
    (prior ? open : added).push(entry);
  }
  for (const [id, finding] of previous) {
    if (current.has(id)) continue;
    const outcome = outcomes.get(id);
    const entry = "`" + id + "` — " + finding.component;
    if (outcome?.status === "resolved") {
      resolved.push(entry + ": " + outcome.evidence);
    } else {
      notRechecked.push(entry + ": " + (outcome?.evidence ?? "Absent from the current report. Resolution was not verified."));
    }
  }

  console.log("# Handoff report comparison\n");
  printGroup("New", added);
  printGroup("Still open", open);
  printGroup("Resolved", resolved);
  printGroup("Not rechecked", notRechecked);
} catch (error) {
  console.error("Could not compare reports: " + error.message);
  process.exitCode = 1;
}
