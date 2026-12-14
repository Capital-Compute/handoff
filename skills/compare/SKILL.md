---
name: compare
description: Compare two Handoff reports by finding ID and show new, still open, resolved, and not rechecked findings.
argument-hint: "[previous-report] [current-report]"
disable-model-invocation: true
---

Run the bundled report comparison script with Node.js. Use the two report paths given by the user, in previous-then-current order. Accept quoted paths with spaces. With no arguments, use `HANDOFF.md` and `HANDOFF-current.md` if both exist. If a path is missing or only one path was supplied, ask for the pair.

```sh
node "${CLAUDE_PLUGIN_ROOT}/skills/handoff/scripts/compare-reports.mjs" "HANDOFF.md" "HANDOFF-current.md"
```

For a copied skill, locate the script in the sibling `handoff/scripts` directory. Pass paths as individual shell arguments. Show the script's result or error in chat and preserve both reports. If Node.js or shell permission is unavailable, tell the user what prevented the comparison.
