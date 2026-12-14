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

| Command | What it does |
|---|---|
| `/capital-compute-handoff:audit` | Runs the same full audit as `/capital-compute-handoff:handoff` and writes `HANDOFF.md`. |
| `/capital-compute-handoff:review [base-ref]` | Reviews staged and unstaged tracked changes by default, or committed branch changes since the merge base with a local ref such as `main`. Returns findings in chat. |
| `/capital-compute-handoff:describe [base-ref]` | Drafts a pull request title and description in chat from the same local diff scope as review. |
| `/capital-compute-handoff:validate [report-path]` | Checks the specified report, or `HANDOFF.md` by default, using the bundled Node.js validator. |
| `/capital-compute-handoff:compare [previous-report] [current-report]` | Compares two reports by finding ID. With no paths, uses `HANDOFF.md` and `HANDOFF-current.md` if both exist. Requires Node.js. |

Quote report paths that contain spaces.

### Codex CLI and shared skills

For repo-local setup, copy the folders inside [`skills/`](skills/) into `.agents/skills/` in the project you want to review. In Codex, invoke `$handoff` for the full review or `$describe` to draft a pull request description. For other clients that support Agent Skills, use their skill discovery location and invocation.

The Codex plugin manifest also points at this same skills directory. The Node.js report tools run directly in a terminal.

### Cursor

Copy the folders inside [`skills/`](skills/) into `.cursor/skills/` in your project, then ask to run the handoff skill.

## What it measures against

The report is not a generic checklist. It applies the three standards our engineers use when they assess a codebase they did not write, and each is a skill you can also run on its own:

| Skill | Covers |
|---|---|
| [`evaluate-frontend`](skills/evaluate-frontend/) | structure, state and data fetching, lifecycle states, routing, styling, accessibility, i18n, security, testing |
| [`evaluate-backend`](skills/evaluate-backend/) | ownership and layering, boundary validation, identity and authorization, multi-tenancy, data and migrations, events, testing |
| [`evaluate-aws`](skills/evaluate-aws/) | stack structure, IAM, secrets, edge security, messaging, data protection, recovery, observability, cost, CI/CD |

Handoff applies a baseline review to each repository and uses the specialist checks that fit its stack. `HANDOFF.md` shows the review scope, prioritized findings with file and line references, suggested fixes, and how to verify them. The default review reads source and configuration. If you request runtime checks, the report records what ran and what could not be verified.

## Validate a report

If Node.js is available, run the bundled validator to check that cited files and line ranges exist and that every finding includes a verification step. From your Handoff checkout, pass the path of the reviewed repository and, optionally, a report path relative to that repository:

```sh
node "./skills/handoff/scripts/validate-report.mjs" "/path/to/reviewed-repo" "HANDOFF.md"
```

The check is read-only. Assess whether the cited lines support each finding during review.

## Export findings as JSON

Run the export after validating the report. It prints versioned JSON to standard output with finding IDs, severity, proposed fixes, verification steps, source locations, and previous finding outcomes.

```sh
node "./skills/handoff/scripts/export-report.mjs" "/path/to/HANDOFF.md" > handoff.json
```

## Compare two reviews

Keep the previous report and ask Handoff to review the repository again using that report as its baseline. Handoff reuses the ID for each recurring issue and saves the new report separately. It records why a previous issue is resolved or could not be rechecked.

Compare two reports that contain finding IDs:

```sh
node "./skills/handoff/scripts/compare-reports.mjs" "/path/to/HANDOFF.md" "/path/to/HANDOFF-current.md"
```

The comparison groups findings into new, still open, resolved, and not rechecked. A finding absent from the new report remains not rechecked unless the new review explicitly records a resolution with evidence. Reports created before finding IDs can still be validated. Use your first report with IDs as the comparison baseline.

## Run regression tests

From the Handoff checkout, run the report-tool and fixture behavior tests with Node.js 20 or later:

```sh
node --test
```

To also test the review workflow, sign in to Claude Code and run:

```sh
node tests/run-audit-evals.mjs
```

The live suite runs broken and fixed versions of a web form, a CLI exporter, and an ASP.NET API, plus a clean library and a multi-package workspace. It records runtime, findings, expected bug detection, and invalid citations. The fixed cases also check that the previous issue is recorded as resolved and that the baseline report stays intact. Reports and logs are written to the temporary directory printed by the runner. To run a subset, pass fixture names such as `fixed-dotnet` or `workspace`.
