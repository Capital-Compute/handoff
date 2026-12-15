---
name: evaluate-frontend
description: >-
  Evaluate an external web frontend codebase (SPA, React or similar) against an
  opinionated engineering standard: structure, state and data fetching,
  lifecycle states, routing, styling, accessibility, i18n, security, testing and
  review gates. Use when asked to audit, assess, score or review a frontend
  project or a frontend pull request you did not write.
---
# Evaluate a frontend

Audit a frontend project and report evidence-backed findings against the rules in
[checklist.md](checklist.md).

## Inputs

- Repository path, or a diff range for a PR review.
- Optional: the areas that matter most, and a running instance URL.

## Method

1. Discover the stack before you judge it. Read `package.json`, lockfiles, bundler, test,
   lint and CSS config, and any agent or contributor guide. Record framework and major
   versions. A rule tagged for a stack applies only when that stack is present.
2. Find the project's own rules and task-runner targets. Judge against them as well as
   the checklist, and note where they conflict.
3. Run the cheap gates the project defines: install from the frozen lockfile, type check,
   lint, unit tests, production build. Record the exact commands and results. A runner
   crash with zero failures is "not reproduced", not a pass.
4. Sample the highest-impact user flows that exist. Follow a primary route from
   navigation to data rendering and a write from input through the request and back to
   the UI. Check what happens on failure, retry, and overlapping requests. Read the
   shared client or state handling before attributing a defect to a component. For
   accessibility, trace the rendered semantics or the focus path and state whether it
   was also verified in a browser.
5. Grep for the red flags in each checklist section. Confirm every hit by reading the
   code. A grep match alone is not a finding.
6. When a running instance exists, check visual and network claims in a real browser.
   Source reading cannot prove layout, focus visibility or request routing.
7. Score each checklist section and write the report.

## Evidence rules

- Cite `path:line` for every finding. Quote the smallest snippet that proves it.
- Separate "verified" (read, ran or measured) from "inferred" and "not checked".
- Say "not reproduced" rather than "not broken" when a probe finds nothing.
- Validate a scripted probe with a positive control before trusting a negative result.
- Do not report style preferences as defects. Tag them `preference`.

## Severity

| Level | Meaning |
|---|---|
| Blocker | Security exposure, data leak across users or tenants, or a broken core flow |
| High | Likely user-visible defect or race; missing a11y on core controls; untested critical path |
| Medium | Maintainability or consistency risk that will produce defects over time |
| Low | Hygiene, naming, minor drift |

## Report

```markdown
# Frontend evaluation: <project>

Stack: <framework/version, bundler, CSS, test runners>
Scope: <paths or diff range>. Commands run: <list with results>

## Verdict
<PASS | PASS WITH RISKS | FAIL>, then three sentences on the main reasons.

## Scorecard
| Area | Rating (Strong/Adequate/Weak/Missing/N/A) | Key evidence |

## Findings
| # | Severity | Area | Finding | Evidence (path:line) | Fix |

## Not verified
<what could not be checked, and why>
```

Keep the verdict honest. FAIL on any Blocker. PASS WITH RISKS when High findings exist.
