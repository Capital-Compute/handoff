---
name: audit
description: Run the full Handoff production-readiness audit and write HANDOFF.md.
argument-hint: "[audit instructions]"
disable-model-invocation: true
---

Run `capital-compute-handoff:handoff` using the Skill tool. Pass the user's audit instructions, if any, as its arguments.

If the nested skill is unavailable, read `${CLAUDE_PLUGIN_ROOT}/skills/handoff/SKILL.md` and follow it directly. Resolve its references relative to that skill folder. For a copied skill, use the sibling `../handoff/SKILL.md` instead.

Keep the same audit scope, report format, overwrite check, and completion steps as Handoff.
