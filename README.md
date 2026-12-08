# Capital Compute Handoff

Built an app with AI and not sure it is ready for real users? Run one command and get an honest production-readiness report: what is built, what is risky, and what it would take to ship it safely.

If you want, you can then send that report to Capital Compute's engineers for a fixed quote. That part is optional.

## What it promises

- **Handoff reviews your local checkout.** It doesn't upload the repository to Capital Compute. The report contains no source excerpts or secret values.
- **Nothing is sent without your yes.** You read the report first, and if you want a quote it goes from your own mail client, so you see exactly what is shared.
- **The report is yours** either way, saved as `HANDOFF.md`.

## Install

### Claude Code

```
/plugin marketplace add Capital-Compute/handoff
/plugin install capital-compute-handoff@capital-compute
```

Then, in your project, run `/capital-compute-handoff:handoff`.

### Cursor

Copy the four folders inside [`skills/`](skills/) into `.cursor/skills/` in your project, then ask the agent to "run the handoff skill".

## What it measures against

The report is not a generic checklist. It applies the three standards our engineers use when they assess a codebase they did not write, and each is a skill you can also run on its own:

| Skill | Covers |
|---|---|
| [`evaluate-frontend`](skills/evaluate-frontend/) | structure, state and data fetching, lifecycle states, routing, styling, accessibility, i18n, security, testing |
| [`evaluate-backend`](skills/evaluate-backend/) | ownership and layering, boundary validation, identity and authorization, multi-tenancy, data and migrations, events, testing |
| [`evaluate-aws`](skills/evaluate-aws/) | stack structure, IAM, secrets, edge security, messaging, data protection, recovery, observability, cost, CI/CD |

Handoff applies a baseline review to each repository and uses the specialist checks that fit its stack. `HANDOFF.md` shows the review scope, prioritized findings with file and line references, suggested fixes, and how to verify them. The default review reads source and configuration. If you request runtime checks, the report records what ran and what could not be verified.
