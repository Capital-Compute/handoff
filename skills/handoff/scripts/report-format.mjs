const findingColumns = [
  "Severity", "Component", "Finding and impact", "Evidence", "Fix", "How to verify",
];

const idFormat = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function section(report, heading) {
  const lines = report.split(/\r\n|\n|\r/);
  const start = lines.findIndex((line) => line.trim() === heading);
  if (start === -1) return null;
  const end = lines.findIndex((line, index) => index > start && /^## /.test(line));
  return lines.slice(start + 1, end === -1 ? undefined : end);
}

function tableCells(line) {
  return line.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((cell) => cell.trim());
}

function readTable(lines, columns, label) {
  const header = lines.findIndex((line) =>
    tableCells(line).join("|").toLowerCase() === columns.join("|").toLowerCase());
  if (header === -1) return null;

  const divider = tableCells(lines[header + 1] ?? "");
  if (divider.length !== columns.length || divider.some((cell) => !/^:?-{3,}:?$/.test(cell))) {
    throw new Error("The " + label + " table needs a valid Markdown divider.");
  }

  const rows = [];
  for (const line of lines.slice(header + 2)) {
    if (!line.trim().startsWith("|")) break;
    const cells = tableCells(line);
    if (cells.length !== columns.length) {
      throw new Error(label + " row " + (rows.length + 1) + " has the wrong number of columns.");
    }
    rows.push(cells);
  }
  return rows;
}

function findingId(value) {
  const id = value.replace(/^`([^`]+)`$/, "$1");
  if (!idFormat.test(id)) throw new Error("Invalid finding ID: " + JSON.stringify(value));
  return id;
}

export function readFindings(report) {
  const content = section(report, "## Technical findings (for engineers)");
  if (!content) throw new Error("Missing the technical findings section.");
  const noFindings = content.some((line) => /no (?:findings were confirmed|confirmed findings)/i.test(line));
  const withIds = readTable(content, ["ID", ...findingColumns], "Findings");
  const table = withIds ?? readTable(content, findingColumns, "Findings");
  if (!table && !noFindings) {
    throw new Error("Missing the consolidated findings table with a How to verify column.");
  }
  if (!table?.length && !noFindings) {
    throw new Error("The findings table is empty. State if no findings were confirmed.");
  }
  if (noFindings && withIds?.length === 1) {
    const [id, severity, , finding] = withIds[0];
    if (id.toLowerCase() === "none" && /^n\/?a$/i.test(severity) && /^no findings (?:were )?confirmed\.?$/i.test(finding)) return [];
  }

  const ids = new Set();
  return (table ?? []).map((cells) => {
    const id = withIds ? findingId(cells[0]) : null;
    if (id && ids.has(id)) throw new Error("Duplicate finding ID: " + id);
    if (id) ids.add(id);
    const [severity, component, finding, evidence, fix, verification] = withIds ? cells.slice(1) : cells;
    return { id, severity, component, finding, evidence, fix, verification };
  });
}

export function readPreviousFindingOutcomes(report) {
  const content = section(report, "## Changes since previous review");
  const columns = ["Previous ID", "Status", "Evidence"];
  const rows = content ? readTable(content, columns, "Previous findings") : null;
  const outcomes = new Map();
  for (const [rawId, rawStatus, evidence] of rows ?? []) {
    const id = findingId(rawId);
    const status = rawStatus.toLowerCase();
    if (outcomes.has(id)) throw new Error("Duplicate outcome for previous finding: " + id);
    if (!["resolved", "not rechecked"].includes(status) || !evidence) {
      throw new Error("Outcome for " + id + " needs Resolved or Not rechecked and an explanation.");
    }
    outcomes.set(id, { status, evidence });
  }
  return outcomes;
}

export function readCitationGroups(text) {
  const groups = new Map();
  for (const match of text.matchAll(/(?<!`)`([^`\r\n]+)`(?!`)/g)) {
    const reference = match[1];
    const citation = /^(.+?):(\d[\d,– -]*)$/.exec(reference);
    if (citation && !reference.includes("://")) {
      groups.set(reference, { reference, file: citation[1], positions: citation[2] });
    }
  }
  return [...groups.values()];
}

export function readLineRanges(positions) {
  return positions.split(",").map((position) => {
    const range = /^(\d+)(?:[-–](\d+))?$/.exec(position.trim());
    const startLine = Number(range?.[1]);
    const endLine = Number(range?.[2] ?? range?.[1]);
    if (!Number.isSafeInteger(startLine) || !Number.isSafeInteger(endLine) ||
        startLine < 1 || endLine < startLine) {
      throw new Error("line or range is invalid");
    }
    return { startLine, endLine };
  });
}
