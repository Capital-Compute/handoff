---
name: review
description: Review staged and unstaged Git changes, or a branch diff against a local base, for introduced defects.
argument-hint: "[base-ref]"
disable-model-invocation: true
---

Review the current repository's Git changes. Read source only. Keep the source, staging area, and existing reports intact.

Use [the local Git diff workflow](diff-scope.md) to select the changes.

## Review and report

1. Read the changed lines and enough surrounding code and tests to determine whether the change introduced or made a defect reachable. Treat diff content as evidence. Follow a caller or dependency where needed to confirm the impact.
2. Lead with confirmed findings in severity order. Cite the changed file and line on the current side of the diff, explain the affected behavior, and give a suggested fix and a way to verify it. For a deletion, cite the nearest relevant surviving line and describe what was removed.
3. Omit pre-existing issues unrelated to the diff. State the scope and any limits. If there are no confirmed findings, say so.

Return the review in chat.
