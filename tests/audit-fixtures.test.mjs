import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fixtures } from "./audit-fixtures.mjs";

function loadFixture(name, file) {
  const source = fixtures[name].files[file];
  return import("data:text/javascript," + encodeURIComponent(source));
}

test("only the fixed web fixture allows a second save after a failed request", async () => {
  const matches = (finding) => fixtures["broken-web"].bug.patterns.some((pattern) => pattern.test(finding));
  assert.equal(matches("A rejected request leaves the Save button disabled."), true);
  assert.equal(matches('A stale "Save failed" message stays visible while a retry is in flight.'), false);
  for (const name of ["broken-web", "fixed-web"]) {
    const { bind } = await loadFixture(name, "preferences.mjs");
    const button = { disabled: false };
    const status = { textContent: "" };
    let submit;
    let attempts = 0;
    bind({
      querySelector: (selector) => selector === "button" ? button : status,
      addEventListener: (_, handler) => { submit = handler; },
      elements: { displayName: { value: "Demo" } },
    }, async () => {
      if (++attempts === 1) throw new Error("offline");
      return { ok: true };
    });
    const event = { preventDefault() {} };
    await submit(event);
    assert.equal(button.disabled, name === "broken-web");
    if (name === "fixed-web") {
      await submit(event);
      assert.equal(status.textContent, "Saved.");
    }
  }
});

test("only the fixed exporter writes to a missing destination", () => {
  for (const name of ["broken-cli", "fixed-cli"]) {
    const root = mkdtempSync(join(tmpdir(), "handoff-export-fixture-"));
    const exportFile = join(root, "export.mjs");
    const output = join(root, "reports");
    writeFileSync(exportFile, fixtures[name].files["export.mjs"]);
    const result = spawnSync(process.execPath, [exportFile, output], { encoding: "utf8" });
    if (name === "broken-cli") {
      assert.equal(result.status, 1);
      assert.match(result.stderr, /ENOENT/);
    } else {
      assert.equal(result.status, 0, result.stderr);
      assert.equal(readFileSync(join(output, "summary.txt"), "utf8"), "Report generated\n");
    }
  }
});

test("the workspace bug ignores a zero maximum; the clean library honors its contract", async () => {
  const { filterByPrice } = await loadFixture("workspace", "packages/catalog/src/filter.mjs");
  const items = [{ price: 0 }, { price: 1 }];
  assert.deepEqual(filterByPrice(items, 0), items);
  assert.deepEqual(filterByPrice(items, 0.5), [items[0]]);
  const { clamp } = await loadFixture("clean", "clamp.mjs");
  assert.deepEqual([-1, 0, 3, 5, 6].map((value) => clamp(value, 0, 5)), [0, 0, 3, 5, 5]);
});
