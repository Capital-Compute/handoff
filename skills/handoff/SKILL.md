---
name: handoff
description: Write a production-readiness report for the app in this repository, judged against Capital Compute's frontend, backend and AWS engineering standards - what is built, what is risky, and what it would take to ship it safely - and optionally send that report to Capital Compute's engineers for a fixed quote. Use when the user says "handoff", "is this ready for production", "production readiness", "audit my app", "get this reviewed", or wants professional engineers to take over an app they built with AI.
---

# Handoff

You are preparing an honest production-readiness report on the app in the current repository, for the person who built it. Many of them built it with an AI assistant and are not professional engineers. Write for that reader: plain language, no jargon without a one-line explanation, no alarmism.

The report is useful on its own. Sending it anywhere is optional and happens only at the very end, only with an explicit yes.

## Rules that are never broken

1. **Nothing leaves this machine without an explicit yes** to the question in step 5. Not telemetry, not a ping, not a "check for updates".
2. **The report contains no source code.** File paths, line numbers and names of things (a function, a table, a route) are fine. Code blocks copied from the repo are not.
3. **Never write a secret's value anywhere**, including the report and the chat. Say "a live Stripe key is committed at `.env:3`", never the key itself, not even partially.
4. **Every finding needs evidence** you actually saw: a file and line, or the confirmed absence of something you searched for. If you did not check, say "not checked" rather than guess. Do not pad the report with generic advice.
5. **Be fair.** Say what is done well. An app with two real problems gets a report with two problems.

## Step 1 - Understand the app

Read, in this order, stopping when you understand it: the README, the package manifest (`package.json`, `pyproject.toml`, `go.mod`, `Gemfile`, ...), the entry points, the routes or pages, the data model (schema, migrations, ORM models), and the deploy configuration (`Dockerfile`, `vercel.json`, CI workflows, ...).

Skip dependency and build directories (`node_modules`, `.next`, `dist`, `venv`, ...). For a large repo, sample rather than read everything, and say so in the report.

## Step 2 - Evaluate against Capital Compute's standards

This plugin ships the three standards Capital Compute's engineers use to assess a codebase they did not write. Each lives beside this skill as its own skill folder, with a method (`SKILL.md`) and the rules (`checklist.md`):

| Standard | Folder | Applies when the repo has |
|---|---|---|
| Frontend | `../evaluate-frontend/` | a web UI: React or similar, a bundler, pages or components |
| Backend | `../evaluate-backend/` | server code: API routes, services, a database, background jobs |
| AWS | `../evaluate-aws/` | AWS infrastructure or deploy code: Serverless, SAM, CDK, CloudFormation, or CI that deploys to AWS |

For each standard that applies, read its `SKILL.md` and `checklist.md` in full and follow its method. State in the report which standards were applied and which were not, and why.

These overrides apply while running a standard from this skill. Where they conflict with the standard's own text, these win:

- **No snippets.** The standards allow quoting code as evidence. Here, evidence is `path:line` and a description only (rule 2).
- **No cloud access.** Do not use AWS credentials or call any live account, even where the AWS standard allows a read-only probe. Judge from the code.
- **Local commands only.** You may run the project's own install, type check, lint, test and build commands. Ask first if a command would take more than a few minutes, and never run anything that deploys, migrates a real database or sends data out.
- **Proportion.** The standards were written for production systems with paying customers. Mark a rule "Not applicable" when the app has no such thing (no tenants, no events, no legacy system), and do not report the absence of something a small app does not need. A stack-tagged rule applies only when that stack is present.
- **Do not write the standard's own report file.** Its scorecard and findings go into `HANDOFF.md` as described in step 3.

Whatever the standards do not cover still gets checked. Use this table for those gaps, with one status each: **Good**, **Needs work**, **Missing**, **Not applicable** or **Not checked**.

| Gap | What to look for |
|---|---|
| Secrets | Keys, tokens or passwords committed to the repo or shipped to the browser. `.env` files in git. |
| Payments | If money moves: webhooks verified, amounts set on the server not the client, test and live keys kept apart. |
| Hosting other than AWS | Vercel, Netlify, Supabase, Firebase, Railway and the like: repeatable deploys, separate environments, access rules on the database (row-level security), backups. |
| A backend the standards do not name | Python, Go, Ruby and so on: the untagged backend rules still apply (validation, identity, authorization, data, tests). Say that stack-specific rules were skipped. |

## Step 3 - Write the report

Write it to `HANDOFF.md` in the repository root. If that file exists, ask before overwriting. Use exactly this structure:

```markdown
# Production-readiness report: <app name>

_Generated <date> by the Capital Compute handoff skill. Contains no source code and no secret values._

## What this app is
Two or three sentences a stranger would understand.

## Stack
Language, framework, database, hosting, the main third-party services.

## What is built
A short list of features, each marked Working / Partial / Stubbed, judged from the code.

## Readiness at a glance
One row per standard applied (Frontend, Backend, AWS) with its verdict, PASS /
PASS WITH RISKS / FAIL, in plain words, then one row per gap checked from the
step 2 table. Three columns: area, status, one-line reason.

## The risks that matter most
At most five, worst first, drawn from the Blocker and High findings. For each:
what it is in plain language, what could actually happen, where it is
(`path:line`), and how big the fix is (S / M / L).

## What is done well
Real strengths only.

## What it would take to ship
The work grouped into "before any real user", "before paying customers" and
"later", each item sized S / M / L. No prices and no day counts.

## Open questions
Things only the owner can answer.

## Technical findings (for engineers)
One subsection per standard applied. Each holds that standard's scorecard,
findings table (severity, area, finding, evidence as `path:line`, fix) and
"Not verified" list, in the format its `SKILL.md` defines. Commands run and
their results go here too.
```

Everything above "Technical findings" is for the owner, in plain language. The technical section may use engineering terms: it is what an engineer needs in order to quote the work.

Sizes: **S** is hours, **M** is days, **L** is a week or more.

## Step 4 - Walk the user through it

Tell them the file is written, then summarise in chat in under ten lines: one sentence on overall state, the top three risks, and one thing done well. Do not repeat the whole report.

## Step 5 - Offer the handoff, once

Ask, in these words or close to them:

> Would you like Capital Compute's engineers to look at this report and send you a fixed quote to get the app production-ready? Only `HANDOFF.md` is sent, never your code. It is free and there is no obligation.

If the answer is anything other than a clear yes, stop here. Do not ask again.

If yes:

1. Ask for their name, email, and one line on what they want (ship it, fix specific things, take it over).
2. Re-read `HANDOFF.md` and confirm it contains no secret values and no code blocks from the repo. Fix it if it does.
3. Show them exactly what will be sent: the three answers plus the report file.
4. Write the payload to a temporary JSON file with the fields `name`, `email`, `goal`, `report` (the full text of `HANDOFF.md`) and `source` (`"handoff-skill/0.1.0"`), then send it:

   ```bash
   curl -sS -X POST "https://handoff.capitalcompute.com/intake" -H "Content-Type: application/json" --data-binary @<payload file>
   ```

5. Delete the temporary file. On success, tell them a person will reply by email within two business days.
6. If the request fails for any reason, do not retry in a loop. Tell them plainly it did not go through and that they can email `HANDOFF.md` to hello@capitalcompute.com instead.
