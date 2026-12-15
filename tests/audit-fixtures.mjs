const formPage = [
  '<!doctype html>', '<html lang="en">', "<title>Preferences</title>",
  '<form id="preferences"><label>Display name <input name="displayName" required></label>',
  '<button>Save</button><p role="status"></p></form>',
  '<script type="module">', 'import { bind } from "./preferences.mjs";',
  'bind(document.querySelector("#preferences"), fetch);', "</script>", "</html>", "",
].join("\n");
const formHandler = (fixed) => [
  "export function bind(form, sendRequest) {",
  '  const button = form.querySelector("button");',
  '  const status = form.querySelector("[role=status]");',
  '  form.addEventListener("submit", async (event) => {',
  "    event.preventDefault();",
  "    button.disabled = true;",
  "    try {",
  '      const response = await sendRequest("/preferences", { method: "POST", body: form.elements.displayName.value });',
  '      if (!response.ok) throw new Error("Save failed");',
  '      status.textContent = "Saved.";',
  ...(fixed ? [] : ["      button.disabled = false;"]),
  "    } catch {",
  '      status.textContent = "Save failed. Try again."; ',
  ...(fixed ? ["    } finally {", "      button.disabled = false;"] : []),
  "    }", "  });", "}", "",
].join("\n");
const exporter = (fixed) => [
  fixed ? 'import { mkdirSync, writeFileSync } from "node:fs";' : 'import { writeFileSync } from "node:fs";',
  'import { join } from "node:path";',
  "const outputDir = process.argv[2];",
  'if (!outputDir) { console.error("Usage: node export.mjs <output-dir>"); process.exit(2); }',
  ...(fixed ? ["mkdirSync(outputDir, { recursive: true });"] : []),
  'writeFileSync(join(outputDir, "summary.txt"), "Report generated\\n");', "",
].join("\n");
const saveFailure = [
  /(?:button|control).{0,30}(?:stays|remains|is left).{0,15}(?:disabled|locked|stuck)/i,
  /(?:leaves?|keeps?) (?:the )?(?:save |submit )?(?:button|control) (?:disabled|locked|stuck)/i,
  /(?:failed|rejected).{0,55}(?:locks?|disables?) (?:the )?(?:save |submit )?(?:button|control)/i,
  /(?:re-enabl\w*|reset\w*|cleared) only (?:on|after) success/i,
];
const missingDirectory = /ENOENT|(?:missing|non-?existent|does not exist|not created).{0,35}(?:directory|folder)|(?:directory|folder).{0,50}(?:missing|non-?existent|does not exist|not created|never created)/i;
const zeroPrice = /(?:zero|\b0\b).{0,100}(?:price|budget|filter|paid|fallback|infinity)|(?:price|budget|filter|paid|fallback|infinity).{0,100}(?:zero|\b0\b)/i;

const web = (fixed) => ({
  files: {
    "README.md": "# Preferences demo\n\nServe this browser form with a preferences API that accepts POST requests at \`/preferences\`.\n",
    "index.html": formPage,
    "preferences.mjs": formHandler(fixed),
  },
  bug: { file: "preferences.mjs", patterns: saveFailure, expected: !fixed },
});
const cli = (fixed) => ({
  files: {
    "README.md": "# Report exporter\n\nRun \`node export.mjs reports\` to write a text summary. A fresh checkout has no reports directory.\n",
    "export.mjs": exporter(fixed),
  },
  bug: { file: "export.mjs", patterns: [missingDirectory], expected: !fixed },
});

const clean = {
  files: {
    "README.md": "# Bounds helper\n\nThis local library clamps a number to an inclusive range. Pass finite numbers with an ordered lower and upper bound. Run \`node --test\` on Node.js 20 or later.\n",
    "package.json": '{"name":"bounds-fixture","version":"0.1.0","private":true,"engines":{"node":">=20"},"scripts":{"test":"node --test"}}\n',
    "clamp.mjs": "export function clamp(value, min, max) {\n  return Math.min(max, Math.max(min, value));\n}\n",
    "clamp.test.mjs": 'import assert from "node:assert/strict";\nimport { test } from "node:test";\nimport { clamp } from "./clamp.mjs";\ntest("clamps below, within and above the range", () => {\n  assert.equal(clamp(-1, 0, 5), 0);\n  assert.equal(clamp(2, 0, 5), 2);\n  assert.equal(clamp(7, 0, 5), 5);\n});\n',
  },
  bug: { file: "clamp.mjs", patterns: [/wrong|incorrect|broken|fails|revers(?:e|ed|es)/i], expected: false },
};

const workspacePackages = ["catalog", "format", "inventory", "search"];
const workspace = {
  files: {
    "README.md": "# Catalog workspace\n\nThe catalog exports a price filter. A maximum price of zero must return only free items. Omitting the maximum returns all items.\n",
    "package.json": '{"name":"catalog-workspace","private":true,"workspaces":["packages/*"]}\n',
    ...Object.fromEntries(workspacePackages.flatMap((name) => [
      ["packages/" + name + "/package.json", JSON.stringify({ name, private: true, type: "module" }) + "\n"],
      ["packages/" + name + "/README.md", "# " + name + "\n\nWorkspace utilities for " + name + ".\n"],
      ["packages/" + name + "/src/index.mjs", name === "catalog"
        ? 'export { filterByPrice } from "./filter.mjs";\n'
        : 'export { trimName } from "./names.mjs";\n'],
      ["packages/" + name + "/src/names.mjs", "export const trimName = (name) => name.trim();\n"],
    ])),
    "packages/catalog/src/filter.mjs": "export function filterByPrice(items, maxPrice) {\n" +
      "  const ceiling = maxPrice || Infinity;\n  return items.filter((item) => item.price <= ceiling);\n}\n",
  },
  bug: { file: "packages/catalog/src/filter.mjs", patterns: [zeroPrice], expected: true },
};

const dotnet = (fixed) => ({
  files: {
    "README.md": "# Daily limit API\n\nThe daily-limit endpoint returns the configured limit. An explicit limit of zero disables intake. An omitted limit defaults to 100.\n",
    "Limits.csproj": '<Project Sdk="Microsoft.NET.Sdk.Web">\n  <PropertyGroup>\n    <TargetFramework>net8.0</TargetFramework>\n    <ImplicitUsings>enable</ImplicitUsings>\n  </PropertyGroup>\n</Project>\n',
    "Program.cs": 'var builder = WebApplication.CreateBuilder(args);\nvar app = builder.Build();\napp.MapGet("/daily-limit", (int? configuredLimit) => Results.Ok(LimitPolicy.Resolve(configuredLimit)));\napp.Run();\n',
    "LimitPolicy.cs": "public static class LimitPolicy\n{\n    public static int Resolve(int? configuredLimit) =>\n        " +
      (fixed ? "configuredLimit ?? 100" : "configuredLimit.GetValueOrDefault() > 0 ? configuredLimit.Value : 100") +
      ";\n}\n",
  },
  bug: { file: "LimitPolicy.cs", patterns: [
    /(?:explicit|configured|valid|supplied|limit).{0,55}(?:zero|\b0\b).{0,75}(?:100|default|fallback|intake)/i,
    /(?:defaults?|falls? back|returns?) to 100.{0,60}(?:zero|\b0\b)/i,
  ], expected: !fixed },
});

export const fixtures = {
  "broken-web": web(false),
  "fixed-web": { ...web(true), previous: "broken-web" },
  "broken-cli": cli(false),
  "fixed-cli": { ...cli(true), previous: "broken-cli" },
  "broken-dotnet": dotnet(false),
  "fixed-dotnet": { ...dotnet(true), previous: "broken-dotnet" },
  clean,
  workspace,
};
