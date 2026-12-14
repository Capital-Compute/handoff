---
name: validate
description: Validate a Handoff report's file and line references, finding IDs, and verification steps.
argument-hint: "[report-path]"
disable-model-invocation: true
---

From the reviewed repository root, run the bundled report validator with Node.js. Use the report path supplied by the user, or `HANDOFF.md` by default.

```sh
node "${CLAUDE_PLUGIN_ROOT}/skills/handoff/scripts/validate-report.mjs" "." "HANDOFF.md"
```

For a copied skill, locate the script in the sibling `handoff/scripts` directory. Pass any user-supplied path as a single shell argument, including paths with spaces. Report the validator's result and any errors in chat. Do not edit the report or substitute a manual check for an unavailable validator. If Node.js or shell permission is unavailable, tell the user what prevented the check.
