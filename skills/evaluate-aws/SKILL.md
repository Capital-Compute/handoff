---
name: evaluate-aws
description: >-
  Evaluate an external project's AWS infrastructure and delivery (Serverless
  Framework, CloudFormation, SAM or CDK; Lambda, API Gateway, AppSync, Cognito,
  EventBridge, SQS, DynamoDB, RDS, S3, CloudFront; CI/CD) against an
  opinionated standard for stack structure, IAM, secrets, edge security,
  messaging, data protection, recovery, observability, cost and release flow.
  Use when asked to audit, assess, score or review AWS infra or a deploy pipeline.
---
# Evaluate AWS infrastructure

Audit a project's AWS infrastructure and delivery pipeline and report evidence-backed
findings against the rules in [checklist.md](checklist.md).

## Inputs

- Repository path, or a diff range for a PR review.
- Optional: read-only access to a non-production account. Never use production
  credentials for an evaluation.

## Method

1. Inventory the infrastructure code: templates, framework manifests, included fragments,
   CDK apps, parameter files, task-runner targets and CI workflows. Record the IaC tool
   and versions.
2. Build a stack map: each stack, what it owns, its imports and exports, and its deploy
   order. Flag resources owned by more than one stack.
3. List environments and how each is selected (stage, region, account, CI role). Confirm
   that stage and region are independent axes.
4. Read every IAM statement. Read every resource policy (queue, bucket, key, function
   URL).
5. Read the CI workflows: triggers, path filters, permissions, credential method,
   environments, concurrency and promotion chain.
6. Trace a representative release from its CI workflow to environment selection and
   infrastructure definitions. Follow references to shared policies or provider
   defaults before judging a resource. If generated templates or live settings are
   unavailable, report the affected checks as unverified.
7. Search for the checklist's red flags and confirm matches in context.
8. Optional, read-only, non-production only: confirm behaviour with a cheap probe. For
   example, an anonymous `curl` of a static asset, a response-header check, or
   `aws cloudformation describe-stacks`. Prefer one probe to a long theory.
9. Score each section and write the report.

## Safety

- Run no deploy, delete, restore or invoke. This skill only reads.
- Do not print secret values found in files. Name the key and the file only.
- Treat hardcoded account ids, ARNs and hostnames as findings, and redact them in the
  report.

## Severity

| Level | Meaning |
|---|---|
| Blocker | Public data or secret exposure, admin-level IAM, static cloud keys, prod deploy from laptops, no backups on primary data |
| High | Missing DLQs or idempotency, wildcard IAM on data, no PITR, no deletion protection on authoritative stores, weak edge headers |
| Medium | Structural drift, missing retention or tracing, unscoped stage naming, weak change detection |
| Low | Naming and layout hygiene |

## Report

```markdown
# AWS evaluation: <project>

IaC: <tool/version>. Environments: <list>. Scope: <paths or diff range>
Probes run: <list with results, or none>

## Verdict
<PASS | PASS WITH RISKS | FAIL>, then three sentences on the main reasons.

## Stack map
| Stack | Owns | Imports | Deploy order |

## Scorecard
| Area | Rating (Strong/Adequate/Weak/Missing/N/A) | Key evidence |

## Findings
| # | Severity | Area | Finding | Evidence (path:line) | Fix |

## Not verified
<what could not be checked, and why>
```

FAIL on any Blocker. PASS WITH RISKS when High findings exist.
