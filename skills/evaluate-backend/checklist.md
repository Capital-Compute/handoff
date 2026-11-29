# Backend checklist

Each section lists rules, then red flags. Tags such as `[TS]`, `[fp-ts/Effect]`,
`[Laravel]` or `[GraphQL]` limit a rule to that stack.

## 1. Invariants and governance

- Write system invariants as laws. Each has a scope, an owning domain and a concrete
  verification (a test or file).
- A violated law makes a change wrong even when it appears to work.
- Keep unconfirmed rules in a separate candidate list. Follow the conservative reading
  until a human confirms.
- Each fact has one home: laws in specs, ownership and flows in architecture docs,
  commands in the task runner, verification in tests and CI. Reference, do not copy.
- Before a change, name the law, owning layer, source of truth, invariants and
  verification. Stop when any is unclear.

Red flags: invariants stated only in prose with no test; the same rule in several docs
that disagree; no documented source of truth per data set.

## 2. Ownership and layering

- Change behaviour only in the layer that owns it.
- Dependency direction: UI to APIs through client layers; resolvers to their own stores
  and bus; tenant-scoped services to verified auth context. Never UI to persistence.
- A gateway or federation layer holds no business logic.
- Side effects (email, case creation, notifications) run in dedicated handlers, apart
  from rule evaluation.
- An event-bus service owns transport, schema registry and dedup only. Producers build
  payloads. Consumers own business logic.
- Identity hydrates claims. Authorization decides. Neither provisions tenants.
- Shared libraries own their contract and env needs. No root-level config for one leaf.
- Add a shared module only when two consumers need it.
- Generated output (bundles, merged schemas, codegen types) is never edited by hand.
  Change the input and regenerate.
- Freeze a deprecated system. New features go to its replacement. Urgent legacy patches
  are ported forward.

Red flags: business logic in a gateway; edits under `dist/` or generated types; a
"utils" package with one consumer; new endpoints on a system marked deprecated.

## 3. Service structure `[TS]`

- One concern per file: `domain` (schemas, types, errors; no I/O), `container`/`layers`
  (env, connections, clients), `repository` (queries only), `service` (logic),
  `responses` (presentation), and a handler named after its deploy entry.
- One function per package where the platform is serverless. One paradigm per package.
- Handlers do not throw. Map failure to a response at one boundary and run effects only
  at the edge.
- Fixed middleware order: decode event, dedup by event id, input/output logging, error
  logging.
- Validate cheaply before opening connections.
- Arrow constants, curried dependency-first functions, explicit exported return types,
  early returns.
- Reuse shared error classes (retryable vs non-retryable, not found). No new base error.
- Name a program with the verb family its siblings use.
- Modular cloud SDK clients. Run the service's own lint target so lint gets the right
  tsconfig.

Red flags: SDK clients created at module scope or inside repositories; handlers with
`throw`; mixed async/await and effect styles inside one package.

## 4. Functional effects `[fp-ts/Effect]`

- Handler is one `pipe`; `runPromise` only at the boundary.
- The exported program is one `pipe`. No `if`/`return` branching inside `flatMap`. Model
  absence with `Option`.
- Clients and connections are tagged services built in layers. Never constructed in a
  service or repository.
- Manage connections as scoped resources. Close on success and failure.
- Decode each input once.
- No dead error handling and no double logging of what middleware already logs.
- Migrate paradigms one package at a time through one shared adapter. Migrate the shared
  root last.
- A paradigm migration preserves behaviour exactly: exports, return values, thrown vs
  returned errors, SQL, cloud calls, log events. Tests change only in invocation.
- Known traps: schema structs drop unknown keys; `match` argument order; runtime-wrapped
  rejections break class-based `toThrow`; parallel vs sequential traversal defaults.
- Under strict-boolean lint, write explicit null and empty checks.

Red flags: connection closed only on the happy path; the same event decoded in two
layers; `if` inside `flatMap` returning different effect shapes.

## 5. Laravel / PHP structure `[Laravel]`

- Feature split: Controller, Repository, Service, Form Request, Presenter. No extra
  wrappers without need.
- Controllers orchestrate HTTP only: validate, call a service, return.
- No repository interface plus ORM wrapper when one data source exists.
- Narrow contracts (interface segregation).
- Each model trait is one cohesive behaviour.
- Constructor injection. No `app()`, `resolve()` or `new Service()` where the container
  resolves it. Inject the model and use `$this->model->newQuery()`.
- Container bindings only for interfaces, configured primitives or third-party objects.
- Do not refactor unrelated legacy code off the change path.
- `declare(strict_types=1)`, `final` by default, promoted `readonly` properties.
- Intent-revealing English names. Booleans read as state (`isActive`, `canEdit`). Early
  returns. Comments say why.
- Class-based factories beside the model. Never `Model::query()->create()` in tests when
  a factory exists.
- Reuse the shared base model for each connection instead of redeclaring `$connection`.
- Register routes with `Route::middleware(...)`. Never mutate a shared registrar. Static
  segments before `/{id}` bindings.
- Preserve existing event dispatches. Register module listeners in a module provider.

Red flags: controllers that create models, send mail and write audit rows inline;
`XRepositoryInterface` with one implementation; service-locator calls in methods;
`$router->middleware(...)`.

## 6. Boundary validation

- Decode every external boundary (env, HTTP event, queue message, DB row) with a schema
  before business logic. No hand-rolled validation.
- Use a closed set of command or action types defined in one schema. A new type changes
  the schema and the event schema together.
- Validate identifiers at creation. Derive dependent resource names deterministically.
- Normalise identifiers (for example username case) the same way on every entry path.
- Know how the router extracts path segments. Do not trim or decode by accident.
- Query and filter field names pass an explicit whitelist that maps to qualified
  columns.

Red flags: `if (!body.x)` checks; `as` casts on rows; user-supplied field names in SQL;
one entry path lowercasing and another not.

## 7. API design and contracts

- A federated API cannot deploy without its sources. Use one merge strategy for all.
- Regenerate generated artifacts before query validation in CI.
- `[GraphQL]` A schema change passes validation of every client operation in the repo,
  and against the default branch in CI.
- Treat similar endpoints as different until request, response, validation, data source
  and side effects match.
- An endpoint's contract includes path, aliases, method, middleware order, timeouts and
  audit hooks.
- Never reuse a server-rendered route namespace for JSON.
- Document each endpoint: status codes, envelope, validation, connection, side effects.
- Cutovers keep consumer behaviour: unwraps, credentials, CORS, error fallbacks.
- Rate-limit every authenticated API group.
- Not-found and server errors return distinct statuses and are logged.
- Generate client and tool types from OpenAPI. Regenerate after spec changes.

Red flags: field removals without repo-wide operation checks; throttling commented out;
errors returned as 200 HTML; hand-written types for a spec that exists.

## 8. Identity

- Establish identity from a verified signed token (signature, expiry, issuer) before any
  authorization decision or tenant-scoped write.
- Invalid or missing credentials deny at the authorizer. They do not throw through the
  gateway.
- Prefer a bearer token over a session when both are present.
- Federated sign-up matches on email and tenant, never email alone. Test the collision.
- Link an IdP identity to an existing user instead of duplicating. Respect per-tenant
  "no auto-create" policy.
- Scope identity triggers to their exact trigger source.
- Overlay role, group and org-unit claims from live data at token issue.
- Tenant-binding claims are set once and immutable outside a documented migration.
- Token lifetime and flow fit the client type: short for embedded and automation flows,
  client credentials with scopes for machine to machine.
- Internal service calls authenticate with an internal credential and scope user lookup
  by an explicit tenant header.

Red flags: JWT decoded without verification; account linking by email; claims copied
from the IdP without refresh; internal token accepted without tenant scope.

## 9. Authorization and multi-tenancy

- A tenant never reads or mutates another tenant's data. Storage keys, connection choice
  and auth context use the authenticated tenant, never client input alone.
- Downstream code trusts only identity from the authorizer context.
- Each API surface has one authoritative authorization layer. Authorize every action at
  the surface that exposes it.
- No ad-hoc role checks that duplicate a policy engine's decision for the same action.
- Allow only on an explicit ALLOW. No matching policy means deny.
- Resource entities for policy evaluation load under the token's tenant. Ownership
  attributes come from stored data, never the payload.
- Policy store uses strict schema validation. Each action maps to an entity type through
  an explicit map. Derive action and entity ids deterministically.
- Model roles as an explicit hierarchy from verified claims.
- Policy as code: services ship their own policy files into a central store; schema
  declares actions before policies use them; never change a policy's principal in place.
- Realtime subscriptions use an allow-list scoped to tenant and user, never a wildcard
  deny-list.
- HTTP frameworks put route permissions in route middleware. Integrity checks (child
  belongs to parent) stay explicit in the flow and return 404.
- Hierarchical access: non-global users see self plus descendants only. A designated
  global id means no filter. A missing or invalid unit never defaults to global.
- Records outside the caller's tenant or scope return 404, not 403.
- Keep a hierarchy algorithm in one reference implementation. Ports test the same cases.
- Warm serverless containers purge the previous tenant's connection before the next.
- Tenant identity metadata is immutable after provisioning.

Red flags: `tenantId` argument used to pick a partition; `divisionId ?? GLOBAL`; 403 on
another tenant's id; static DB singletons in Lambda; `authorize()` buried in new
controllers; default-allow on no match.

## 10. Data storage and migrations

- Separate configuration data from transactional records.
- Single-table NoSQL: partition key is the tenant, sort key `{entityType}|{id}`. Access
  only through documented fixed indexes. No scans.
- One service owns schema DDL. Others never author it.
- One-off data migrations are separate from schema migrations. Handlers are thin, loop
  tenants, log, and support `dryRun` for destructive writes.
- Data-patch files carry `{from?, to}` per field. Write only `to`.
- Provisioning is an ordered pipeline with rollback of completed steps.
- Deprovisioning deletes every item under the tenant in every shared store.
- Large tables: add columns online in a separate statement from the index.
- No heavy index builds or backfills inside a per-tenant migrate fan-out. Run them per
  tenant, off-peak, with short lock-wait timeouts.
- Order: column, writers with tests, backfill, index, read paths.
- Backfills are scripts, not migrations. Update only NULL rows. Never insert. Batch by
  primary key. Pause on replica lag. Count rows before production.
- Snapshot semantics: store the value known at write time. Upserts do not clear columns
  they do not own.
- Prove engine-specific DDL behaviour on staging. Size the largest tenant first.
- Keep schema mirrors (warehouse bootstrap, test dumps) in step.
- Retain production data stores on stack removal. Deploy data stacks before consumers.
- One access mechanism per store for new code.
- Count usage by a stable correlation id, not raw rows. Treat free-form producer strings
  as an open set.

Red flags: two services writing DDL; `ALTER TABLE ... ADD COLUMN ..., ADD INDEX ...` on a
hot table; backfills in deploy-time migrations; scans on a shared table.

## 11. Events and async work

- Publish to a named custom bus with a stable source per producing domain.
- Events conform to registered schemas, tested in CI.
- A partial publish failure is fatal. Check the failed-entry count.
- Consumers are idempotent. Record the event id in a dedup store; a duplicate is
  success.
- One upstream fact triggers one downstream execution despite retries.
- Fan-out events carry the tenant reference.
- Classify failures as retryable or non-retryable through one shared helper.
- Pipeline shape: trigger, load tenant rules, filter, drop collisions, persist an audit
  row, emit typed commands, each ending COMPLETED or FAILED.
- Scheduled work fans out per tenant. No single giant job.
- External schedules match state: ACTIVE means the schedule exists. 404 on delete is
  success. Every step sends the same idempotency token.
- Know what wakes a delayed job and whether later edits reschedule it.
- Never run old and new schedulers or consumers together when duplicates are unsafe.
- Long exports use a status machine, a queue-backed job, signed URLs and polling.

Red flags: unchecked `putEvents` results; consumers without dedup; no tenant in fan-out
payloads; state flag and external schedule able to diverge.

## 12. Observability and integrations

- Structured logs with a configurable level, service annotations and duration spans.
- Log once. Middleware that logs errors means the program does not.
- Every error branch is logged with enough context to trace a request.
- Use the framework's fakes for external boundaries in tests.
- Third-party credentials come from ignored local files or secret stores, never tracked
  files.

## 13. Testing

- HTTP backends default to integration tests that boot the app. Unit tests only where
  integration cannot reach.
- Serverless TS uses three tiers: unit (pure), narrow (handler with mocked I/O), broad
  (real cloud and auth).
- Names describe behaviour. Assert observable behaviour. Arrange, Act, Assert. One
  behaviour per test.
- Order: validation, happy path, access restriction, data-provider variants, edge cases.
- Factory-first data. Helpers and data providers only for real repetition.
- Assert DB state when persistence is the behaviour. New writes extend sibling tests.
- Run jobs through the framework's synchronous dispatch, not by calling `handle()`.
- Every access-control law has a test, including the cross-tenant case.
- One test file per unit. Shared stubs in a local fixtures file.
- Never weaken or skip tests to pass. A behaviour-preserving port adds no assertions the
  source lacked.
- Browser tests cover real screens only. Validation, jobs and third parties belong in
  backend tests.

Red flags: no cross-tenant test; mocked repositories where an integration test was easy;
`skip`/`only` committed; tests asserting internals.

## 14. Legacy migration

- Lock a migration profile first: sources, destination, route convention, consumer
  inventory, validation environment, cutover strategy.
- Inventory from code: routes, consumers (frontends, server callers, tests), and
  non-HTTP workloads.
- Partial ports record each behavioural difference and which side wins.
- Port mechanically. No refactors, new layers or "hardening" inside the port. Record
  improvements as follow-ups.
- Ordered tasks: contract tests, code and routes, consumer rewire, UI tests.
- A red contract test may fail only because of the missing behaviour.
- Deprecate legacy routes only after every consumer moved.
- Record deploy, dual-run, rollback and irreversible-write concerns in the spec.

## 15. Verification and delivery

- Run the smallest relevant check first, then broader ones across boundaries. Verify
  failure paths.
- Report what changed, what ran, what passed, what failed, what was not verified, and the
  risks.
- Repair at the root cause in the owning layer. Never hide the symptom.
- Commands come from the task runner. CI workflow files define the merge gates.
- Hotfixes branch from the latest release tag, cherry-pick commits already on the default
  branch, refuse a dirty tree, abort on conflict, and never force-push.
