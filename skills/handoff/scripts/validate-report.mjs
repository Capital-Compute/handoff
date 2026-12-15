import { readFileSync, realpathSync, statSync } from "node:fs";
import { isAbsolute, relative, resolve, sep, win32 } from "node:path";
import { readCitationGroups, readFindings, readLineRanges, readPreviousFindingOutcomes } from "./report-format.mjs";

function validateFindingRows(report, errors) {
  const findings = readFindings(report);
  findings.forEach(({ id, verification }, index) => {
    if (/^(?:|[-–—]+|n\/?a|none|tbd|todo|not applicable|not specified)[.!]?$/i.test(verification)) {
      errors.push("Finding " + (id ?? index + 1) + " needs a verification step.");
    }
  });
  readPreviousFindingOutcomes(report);
  return findings.length;
}

function isOutside(root, path) {
  const location = relative(root, path);
  return isAbsolute(location) || location === ".." || location.startsWith(".." + sep);
}

function sourceLineCount(root, file) {
  if (isAbsolute(file) || win32.isAbsolute(file) || file.includes(":")) {
    throw new Error("use a repository-relative source path");
  }
  const target = resolve(root, file.replaceAll("\\", "/"));
  if (isOutside(root, target)) throw new Error("source path leaves the repository");
  const realTarget = realpathSync(target);
  if (isOutside(root, realTarget)) throw new Error("source resolves outside the repository");
  if (!statSync(realTarget).isFile()) throw new Error("source path is not a file");

  const contents = readFileSync(realTarget, "utf8");
  return contents.length ? contents.replace(/(?:\r\n|\n|\r)$/, "").split(/\r\n|\n|\r/).length : 0;
}

function validateCitations(report, root, errors) {
  const citations = readCitationGroups(report);
  const lineCounts = new Map();
  for (const { reference, file, positions } of citations) {
    try {
      if (!lineCounts.has(file)) lineCounts.set(file, sourceLineCount(root, file));
      const lineCount = lineCounts.get(file);
      if (readLineRanges(positions).some(({ endLine }) => endLine > lineCount)) {
        throw new Error("line or range is invalid for a file with " + lineCount + " lines");
      }
    } catch (error) {
      const reason = error.code === "ENOENT" ? "source file was not found" : error.message;
      errors.push("Citation " + JSON.stringify(reference) + ": " + reason + ".");
    }
  }
  return citations.length;
}

const [, , repositoryPath = ".", reportPath = "HANDOFF.md", ...extra] = process.argv;
try {
  if (extra.length) throw new Error("Usage: node validate-report.mjs [repository-root] [report-path]");
  const root = realpathSync(repositoryPath);
  const report = readFileSync(resolve(root, reportPath), "utf8");
  const errors = [];
  const findings = validateFindingRows(report, errors);
  const citations = validateCitations(report, root, errors);

  if (errors.length) {
    for (const error of errors) console.error(error);
    process.exitCode = 1;
  } else {
    console.log("Report validation passed: " + findings + " finding rows, " + citations + " distinct citations checked.");
  }
} catch (error) {
  console.error("Could not validate the report: " + error.message);
  process.exitCode = 1;
}
