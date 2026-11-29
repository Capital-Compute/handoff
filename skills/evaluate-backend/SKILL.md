---
name: evaluate-backend
description: >-
  Evaluate an external backend codebase (TypeScript/Node services, PHP/Laravel
  apps, GraphQL or REST APIs) against an opinionated engineering standard:
  ownership and layering, boundary validation, identity and authorization,
  multi-tenancy, data and migrations, events, testing and evidence. Use when
  asked to audit, assess, score or review a backend project or backend PR you
  did not write.
---
# Evaluate a backend

Audit a backend project and report evidence-backed findings against the rules in
[checklist.md](checklist.md).

## Inputs

- Repository path, or a diff range for a PR review.
- Optional: priority areas, the tenancy model, and a reachable non-production environment.

## Method

1. Map the system first. For each service record: owner, source of truth for its data,
   inbound and outbound dependencies, API surfaces, and the auth layer on each surface.
   A service with no stated source of truth is itself a finding.
2. Find the project's own invariants (specs, ADRs, contributor or agent guides) and its
   task-runner targets. Judge against them and against the checklist.
3. Identify the tenancy model: single tenant, shared schema, schema per tenant, or
   database per tenant. Sections 6 and 7 depend on it.
4. Run the gates the project defines: install from the lockfile, compile or type check,
   lint, unit and integration tests. Record commands and results.
5. Trace three paths end to end, reading every layer:
   - one authenticated write, from request to storage;
   - one cross-tenant or cross-scope read attempt;
   - one async path, from event publish to consumer side effect.
6. Grep for each section's red flags. Confirm every hit by reading the code.
7. Score each section and write the report.

## Evidence rules

- Cite `path:line` for every finding.
- Separate "verified" (read, ran or exercised) from "inferred" and "not checked".
- Never claim a flow works from partial reading. Every step the call takes must be read
  or exercised.
- A violated invariant is a defect even when tests pass.
- Tag style preferences `preference`. They are not defects.

## Severity

| Level | Meaning |
|---|---|
| Blocker | Cross-tenant access, auth bypass, identity from client input, data loss, secret exposure |
| High | Unvalidated boundary, non-idempotent consumer, lost events, unsafe migration, missing tests on access control |
| Medium | Layering or ownership drift, duplicated rules, weak error handling or observability |
| Low | Naming, style, minor duplication |

## Report

```markdown
# Backend evaluation: <project>

Stack: <languages, frameworks, data stores, messaging>
Tenancy model: <model>. Scope: <paths or diff range>
Commands run: <list with results>

## Verdict
<PASS | PASS WITH RISKS | FAIL>, then three sentences on the main reasons.

## System map
| Service | Owns | Source of truth | Surfaces and auth layer |

## Scorecard
| Area | Rating (Strong/Adequate/Weak/Missing/N/A) | Key evidence |

## Findings
| # | Severity | Area | Finding | Evidence (path:line) | Fix |

## Not verified
<what could not be checked, and why>
```

FAIL on any Blocker. PASS WITH RISKS when High findings exist.
