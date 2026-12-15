---
name: describe
description: Draft a pull request title and body from a local Git diff, with no remote changes.
argument-hint: "[base-ref]"
disable-model-invocation: true
---

Draft a title and a paste-ready Markdown body for the selected changes. Use the [local Git diff workflow](../review/diff-scope.md) from the sibling `review` skill. If the diff is empty or the requested base cannot be resolved, report the scope problem and stop.

- Make the title describe the main behavior changed.
- Include `## Summary` and `## Changes`. Describe what changed and why it matters. Use the diff for facts and state any important unknowns.
- Include `## Testing`. Identify test changes and only claim a test passed if there is a result from this conversation. Otherwise mark testing as unverified and suggest one relevant check.
- Omit optional tool attribution. Keep the draft in chat. Do not edit files, commit, push, open, or update a pull request.
