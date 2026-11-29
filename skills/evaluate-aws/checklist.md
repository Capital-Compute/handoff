# AWS checklist

Each section lists rules, then red flags. `[Serverless]` marks rules specific to the
Serverless Framework; the principle usually carries to SAM, CDK or raw CloudFormation.

## 1. Stack structure and ownership

- The service manifest is an index. Functions and resources come from included files,
  never inline.
- One file per function. One file per resource group, prefixed by AWS kind (`s3-`,
  `sqs-`, `iam-`, `cw-`). State machine definitions in their own files.
- Cross-service infrastructure (shared tables, network, parameters, identity,
  certificates) lives in a shared-infra area. Domain resources stay with their domain.
- Each authority has one owning stack: policy store and schema, tenant DDL, event bus and
  schemas. Others deploy content into it but never become a second writer.
- Deploy in dependency order: shared data stores, domain data stacks, source APIs,
  aggregating APIs, applications, frontends.
- Changing a shared table's keys or indexes updates the table stack, every writer and the
  key reference doc together.
- Generated artifacts are derived. Change the source and regenerate.
- Shared-infra deploy targets require explicit project, stage and region, and fail fast
  when one is missing.

Red flags: a single template with hundreds of inline resources; two stacks declaring the
same logical resource; consumers deployed before producers.

## 2. Template and framework conventions

- `[Serverless]` `configValidationMode: error`.
- Stage and region are CLI-overridable with safe defaults, and every deploy passes both
  explicitly.
- A deployment bucket per stage and region.
- Stage is not region. Resolve region-specific values from a shared parameters stack or
  region-suffixed params.
- Per-stage values live in one params file with default, dev, pre-prod and prod groups.
- Use the right interpolation: per-stage param, same-file reference, CLI option, stage in
  names, cross-stack output, file include.
- Read shared infra (subnets, DB names, region code) from stack outputs, not literals.
- Build ARNs with intrinsics (`!Sub`, `!Join`, `!GetAtt`, `AWS::AccountId`,
  `AWS::Region`). Never literal account ids or regions.
- Every physical name and export includes the stage. Unsuffixed legacy exports exist only
  under a condition for canonical stages.
- Plugin-managed resources outside CloudFormation (S3 sync) are invisible to change
  sets. "No changes" says nothing about static files.
- Prune old function versions automatically.
- Know framework-generated logical ids before referencing them (for example API stage
  resources), and add `DependsOn` where mappings race.
- Deletion protection on authoritative and stateful resources (policy stores, tables,
  user pools).
- Names derived from sanitised file names can collide. Check for duplicates.
- Know which properties force replacement. Create a new logical id instead of an
  in-place change that is rejected or replaces data.
- Custom domain names are unique per account and region. Stages sharing an account need
  distinct domains.
- Confirm the stage a target deploys actually selects the intended param group.

Red flags: `arn:aws:...:123456789012:...` literals; region hardcoded in names; exports
without stage suffix; deploy commands missing `--stage` or `--region`.

## 3. Lambda

- Current LTS runtime, arm64, short default timeout (about 10s). Longer timeouts per
  function with a stated reason.
- Package functions individually, exclude dev dependencies, bundle with one shared
  config.
- Enable HTTP keep-alive and source maps for Node.
- Provider-level env holds only cross-cutting values (stage, region, log level, service
  name). Function-specific values go in the function file.
- Active tracing on.
- Warm containers purge per-tenant or per-caller state and connections before the next
  request.
- Decode env and events with a schema before business logic.
- Destructive one-off functions support `dryRun`. Treat a no-payload invoke as
  write-capable.
- Functions that reach databases run in private subnets with tight security groups and
  only the egress they need.
- Functions that start long AWS operations return on acceptance and document that 200
  means accepted, not done.
- Prefer a managed data API with per-tenant secrets over drivers with embedded
  credentials.
- Operational functions (recovery, migrations) are invoke-only. No HTTP or load-balancer
  route.

Red flags: 900s default timeout; x86 with no reason; one bundle for all functions;
secrets in provider env; module-level DB connections keyed on first use.

## 4. APIs and gateways

- Every route has an authorizer. Unauthenticated routes are explicit and justified.
- Each surface has one authoritative authorization layer.
- Authorizers return deny on bad or missing credentials. They do not throw.
- Resolvers trust only identity from the authorizer context.
- Shared load-balancer listener priorities are allocated in reserved blocks per stage.
  Adding a rule adds a priority for every stage.
- Federated APIs: sources deploy first and associate through IaC.
- Schema changes validate against every client operation, including those on the
  default branch.
- Custom domains use an empty base path so stage names stay out of public URLs.
- Credentialed CORS echoes an allow-listed origin, never `*`, and answers preflight.
- A missing session returns 401 without error-level logging.
- Server ignores client-supplied resource ids where it already knows the right one.
- Realtime channels use per-tenant, per-user allow-lists.
- Rate-limit authenticated API groups.

Red flags: `authorizer` absent on routes; `Access-Control-Allow-Origin: *` with
credentials; authorizer code that throws on token errors.

## 5. Identity (Cognito or equivalent)

- Verify ID tokens (signature, expiry, issuer through JWKS) before any authorization or
  tenant-scoped write.
- Federated sign-up matches email and tenant, never email alone. Link instead of
  duplicating.
- Enforce per-tenant "no auto-create" in the pre-sign-up trigger, scoped to the external
  provider trigger source.
- Pre-token-generation overrides role and group claims from live data.
- Tenant-binding claims are set once at confirmation and immutable afterwards.
- Each app client has one purpose and token profile: code flow for interactive login,
  short-lived tokens for embedded apps, client credentials with scopes for machines.
- Clients no stack imports, and duplicate clients with the same scopes, are cleanup
  items.
- Normalise usernames in one place.

## 6. Authorization policy stores

- Strict schema validation. Every action maps to an entity type.
- Allow only on explicit ALLOW.
- Entity attributes load server-side under the token's tenant.
- A central stack owns store and schema. Services deploy their own policy files, one per
  policy resource.
- Deploy schema changes before policies that reference new actions.
- Never change a policy's principal in place. New file, new logical id.
- Use the entity-based authorize API when hierarchies matter, and verify tokens yourself
  first.
- Do not auto-generate the action map in a pipeline when services ship on different
  cycles.
- Return 404 for resources outside the caller's scope. Missing scope never means global.

## 7. Multi-tenancy

- Partition data by the authenticated tenant. Never key storage on client input.
- Shared multi-entity tables use fixed documented indexes.
- Provisioning is an ordered pipeline with rollback. Deprovisioning deletes every tenant
  partition.
- Internal service calls carry an internal credential and an explicit tenant header.
- Tenant names and derived resources are deterministic and immutable.
- Multi-tenant hostnames: create DNS records per host deliberately. A wildcard
  certificate or alias does not create DNS, and a wildcard CNAME routes hosts you did not
  intend.

## 8. Messaging (EventBridge, SQS, SNS)

- Publish to a stage-scoped custom bus, not the default bus.
- Register event schemas and test producers against them in CI.
- A stable source per producer domain.
- Treat a non-zero failed-entry count on publish as fatal.
- Idempotent consumers with an event-id dedup table (on-demand, TTL, PITR).
- Archive the bus with bounded retention for replay.
- Every async consumer has a DLQ with explicit retention and a redrive policy with a
  finite `maxReceiveCount`.
- Queue visibility timeout exceeds the consumer's maximum processing time (about six
  times the function timeout).
- Rule-target DLQs carry a queue policy allowing the events service to send.
- The bus stack is transport only. Producers build payloads.
- Each logical trigger produces exactly one downstream execution.

Red flags: event source mappings with no DLQ; visibility timeout at or below the function
timeout; `putEvents` responses ignored; events on `default` bus.

## 9. Data stores

- PITR on every table you may need to restore.
- S3 buckets block all public access, default to private, and expire transient objects
  through lifecycle rules.
- S3 origins are reachable only through CloudFront with origin access control.
- On-demand billing for spiky or small tables. TTL for ephemeral items.
- One owner for schema DDL. Data migrations separate from schema migrations.
- Per-tenant DB secrets, with `GetSecretValue` scoped to the tenant-secret prefix and
  data API access scoped to the cluster.
- Applications reach databases through DNS names you control, so a restore can be
  retargeted.
- Retain production data stores on stack deletion.

Red flags: buckets without public-access block; tables without PITR or deletion
protection; apps pointed at raw cluster endpoints.

## 10. Edge and CloudFront

- Billable or abusable third-party keys never reach the browser. Inject at the edge
  (viewer-request function) or proxy server-side. A secret store does not protect a value
  that ships in a public bundle.
- Classify each key: can it be used away from the app to cost money or reputation? If
  not, it is a public identifier.
- Edge proxies gate on session, strip cookies and `Authorization` before forwarding,
  skip injection when the caller already authenticates, and allowlist path segments.
- Verify public exposure of bundles with an anonymous request.
- Response headers policy: HSTS (one year, include subdomains, preload), `nosniff`,
  frame denial or a frame-ancestors allowlist, strict `Referrer-Policy`, and a CSP.
- Never relax a global security header for one feature.
- No bare scheme sources (`img-src https:`) in CSP.
- HTML entry point is `no-store`. Hashed assets are long-lived and immutable. Redirect to
  HTTPS and compress.
- Invalidate the CDN after each static sync.
- Every alias is on the certificate. Roll out a hostname as: distribution, then DNS, then
  use.
- Scope session cookies to the narrowest parent domain that works.
- A dynamic secret reference compiled into edge function code becomes readable in the
  function and the template. Treat it as reduced protection and restrict read access.

Red flags: no response headers policy; cached `index.html`; CSP with `*`; third-party
keys in frontend env files; edge functions forwarding all headers upstream.

## 11. Secrets and configuration

- Read runtime secrets from a secret store at runtime (extension layer or SDK), not
  plaintext env.
- Never commit secrets, tokens, `.env` values or credential files. Local env files are
  ignored.
- A PR gate rejects credential files and scans added lines for secret-shaped values.
- CI assumes roles through OIDC with short sessions. No static cloud keys anywhere.
- One CI role per environment, selected by environment-scoped variables.
- One command switches local environment, run before any stage-scoped action.

Red flags: `AWS_ACCESS_KEY_ID` in CI secrets; `.env` tracked; secrets in params files.

## 12. IAM

- One role per function. Never widen a shared provider role.
- Scope resources to specific ARNs or prefixes. An orchestrator can invoke only its
  workers.
- `Resource: '*'` only where the API cannot be scoped (some describe and list calls).
- No `Action: '*'`.
- CI workflows request minimum token permissions.
- Credentials needing elevated rights (admin or MFA sessions) stay out of the default CI
  path.

Red flags: `iamRoleStatements` at provider level with data actions; `*:*`; managed
admin policies on function roles.

## 13. Disaster recovery

- Recovery is scripted and repeatable (functions or automation), not laptop CLI.
- PITR restores create new resources. Plan restore-back: wait active, delete the broken
  table, back up the restored copy, restore the backup to the original name.
- Re-enable PITR on restored tables once active.
- DNS cut-over is a separate explicit step after resources are available.
- Recovery targets come from deployed config, not the event. Production runs need an
  explicit operator decision.
- DR tooling deploys to every region and environment through CI.
- Event archives allow replay.

Red flags: DR documented only as a wiki of commands; no tested restore-back; no backups.

## 14. Observability

- Every log group has retention: short outside prod, longer in prod. A scheduled sweeper
  catches groups IaC did not create.
- Set retention on log groups you create explicitly.
- Tracing, structured logs, per-stage log level, source maps.
- Dashboards and alarms on critical functions, using success-rate metric maths. Gate
  dashboards per stage.
- Deploy start and finish notifications with status.
- Real-user monitoring uses public app ids; ingestion authenticates through the session.
- Expected auth rejections are not logged as errors.

Red flags: "never expire" log groups; no alarms on DLQ depth or error rate; tracing off.

## 15. Cost

- arm64, short timeouts, individual packaging, version pruning.
- Lifecycle expiry, TTL, bounded archive, DLQ and log retention.
- Dashboards off in non-prod.
- Allowlist proxied third-party paths so users cannot reach costlier tiers.
- Reserve shared ephemeral stages through a lock.

## 16. CI/CD

- Reusable workflows: one generic CI (compile, lint, test, each only when the target
  exists) and one generic CD called per project.
- One task-runner interface for local and CI.
- Change detection by per-project path filters that exclude docs and include lockfile and
  workflow file. Releases diff against the previous release tag.
- Install from a frozen lockfile with cache. Pin runtime and package-manager versions.
  One lockfile type.
- Deploys need CI green. Post-deploy integration tests run against dev.
- Promotion chain: default branch to dev, pre-prod branch to pre-prod in every region,
  release from a version tag to prod in every region. Region matrices do not fail fast.
- Production deploys start only from a version tag and serialise with a concurrency
  group that does not cancel in-progress runs.
- Path-filtered release workflows need a real base to diff against. Create the release
  branch at the previous tag, then push the new commit.
- PR deploys to shared ephemeral stages go through a label and a per-stage lock.
- Environments per stage hold variables, roles and approvals.
- Retries for cloud API calls in CI.
- Deploy jobs state the branch or ref explicitly. Feature-branch pushes never deploy.
- Validate the caller identity against the expected account and region before a deploy.
- Record what was deployed. Stop on a red deploy rather than validating old artifacts.
- Cutovers between schedulers document enable-new and disable-old order.
- Hotfix: branch from the latest release tag, cherry-pick commits already on the default
  branch, refuse a dirty tree or existing remote refs, abort on conflict, never
  force-push, tag through the release process.
- Clean up stale branches on a schedule.

Red flags: deploy on every push; `HEAD~1` diffs for releases; no concurrency on prod;
manual prod deploys; hotfix scripts that force-push or auto-resolve.

## 17. Environments and load testing

- A closed, documented list of valid stages.
- Personal or ephemeral stages share an account only when names, listener priorities and
  domains are namespaced.
- Prod deploys only through CI.
- Document which stages CI deploys. A push does not deploy a stage without a job for it.
- Load tests are active traffic against an explicitly chosen target. Run them through the
  wrapper that loads env and collects results.
