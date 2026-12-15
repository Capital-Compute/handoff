# Baseline repository review

Use the project's entry points, manifests, configuration, and tests to select relevant checks. Apply each check to the components where it matters. Sample a representative path when reviewing every path is impractical, and identify it in the report.

| Check | Where to look | Evidence for a finding |
|---|---|---|
| Core behavior | Trace one main operation from its entry point to its output or state change. Read the failure and cleanup branches. | Show the input or failure condition, the branch taken, and the observed consequence in the code. For example, a failed request leaves a retry disabled because the busy state resets only on success. |
| Tests and build | Inspect test cases, build definitions, lockfiles where the ecosystem uses them, and CI jobs that gate delivery. | Trace a material flow to a gap in relevant tests or to a job that omits or masks a required check. An absent conventional filename alone is insufficient. |
| Configuration and secrets | Inspect versioned config, environment templates, ignore rules, and build definitions for public artifacts. | Show where a required value is ignored or a sensitive value is exposed. Report secret locations and types with values redacted. |
| Delivery and data | Inspect packaging and deployment definitions, environment selection, and storage lifecycle for stateful components. | Show how a release can target the wrong environment, lose persistent data, or lack a required recovery path. Report live settings as unverified when they are absent from the checkout. |
| Payments | Where applicable, trace a transaction and any event handler that changes payment state. Inspect amount ownership, event verification, and duplicate handling. | Follow the path from input or event to the state change. Cite the relevant guards and where they apply. |

Mark a check **Not applicable** when the repo has no relevant component. Use **Not checked** when evidence is unavailable or the check falls outside the reviewed sample. Use **Missing** only when the review establishes that a required control is absent. Include the expected location and search scope in that finding.
