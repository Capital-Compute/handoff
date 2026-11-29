# Frontend checklist

Each section lists rules, then red flags to grep or look for. Tags such as `[React]`,
`[Tailwind v4]` or `[Jest/RTL]` limit a rule to that stack.

## 1. Structure and boundaries

- Search shared component folders before adding a component. Extend or compose instead of
  duplicating.
- Keep feature code in its feature folder. Promote it to shared only when a second
  consumer exists.
- Shared components take no feature-specific changes. A shared change lists every
  consumer and its regression surface.
- A variant prop covers bounded differences only: size, density, state, optional content.
  A different layout, hierarchy or visual identity is a separately named component.
- The same kind of screen (list, detail, form, modal, empty state) looks and behaves the
  same everywhere.
- Persistence goes through backend APIs only. The UI never talks to storage directly.
- Decode and normalise API responses in the client layer, so components see one stable
  shape. Translate between UI shape and API shape in one helper module.
- Do not infer configuration from entity values when an authoritative config query exists.
- Before migrating a legacy endpoint, compare the current owner's contract: auth, tenant
  scoping, identifiers, locale codes, response encoding.
- When the same flow exists for another provider or stack, list its inputs, columns,
  row actions and icons first. Record each deliberate difference.
- Pass class-based client methods as `x => client.method(x)`. A bare method reference
  loses `this`.
- Derive presentation variants (print, export) from a copy. Never mutate shared state in
  place.
- One helper per algorithm. Two code paths running the same grouping or layout logic
  drift.
- Fetch session-wide reference data once and share it through context. Use `null` for
  "not loaded"; on failure fall back to empty so the page still renders.
- Never derive a display label from a machine token. Use the API's name field.
- Feature flags: choose default-on or opt-in on purpose. A feature built on another one
  needs both flags.

Red flags: an `appearance`/`mode` prop that switches between different DOM trees;
components that reach into a global cache without a presence guard; the same fetch in
many sibling components; label strings built by title-casing enum values.

## 2. Code quality and types

- At most one ternary per expression. No nested ternaries.
- Small single-purpose functions named by capability. No vague verbs or implementation
  suffixes.
- No speculative abstraction or defensive code without a defect behind it.
- Decode every external boundary (env, HTTP, URL params, storage) with a schema. No
  hand-rolled validation and no `as` casts on API data.
- Export a schema and its type under one name. Prefer readonly types and explicit return
  types on exports.
- Reuse shared error types. Do not require `instanceof Error` to read a rejection; HTTP
  clients often reject with plain objects.
- Formatter and linter own layout. A committed `.only` is a lint error.
- Know what lint actually covers. A glob that skips `.tsx` leaves most UI unlinted.

Red flags: `as SomeType` on `response.data`; `any` in API clients; lint glob narrower
than the source tree; `.only(` in tests.

## 3. Components and state `[React]`

- Never declare a component inside another component's body. It remounts every render
  and loses state, focus and animation. Enforce `react/no-unstable-nested-components`.
- Call inline render helpers as functions (`renderX()`), never as `<RenderX />`.
- Third-party slot components are module-level and read extra values through the
  library's props passthrough.
- Controlled inputs: the parent owns the value. No local mirror synced through
  `getDerivedStateFromProps` or an effect.
- Mounting a controlled adapter must not fire change callbacks.
- Hold mutation state above conditional UI. It must survive hide, restore and remount.
- A hook with local state is a private copy. After a write, broadcast the change so other
  mounted copies refetch in the background.
- Key effects on route params when the router keeps the component mounted.
- Key enrichment effects on their input, not only on mount. Apply late results through a
  functional updater.
- Key derived config on a value, not on array identity recreated each render.
- Never attach a `ResizeObserver` to the element its callback resizes. Store related
  placement values atomically. Return the previous state object when nothing changed.
- Animate intrinsic width with grid `fr` tracks, not measured pixel widths. A cached
  width also caches font weight, padding and font-load state.
- Keep collapsing elements mounted through the animation, with `aria-hidden` and
  `tabIndex={-1}`.
- Mount shared infrastructure (one tooltip, one portal) once in the owner, not per cell.
  Build ids from an existing unique key, not counters or random values.
- Do not drive responsiveness through state when a re-render refetches. Use CSS.
- Monorepos keep one framework copy: pin `react`/`react-dom` in the bundler alias and the
  test module mapper.
- Fix render warnings (keys, unknown DOM props, uncontrolled to controlled) in the
  component, not the test.

Red flags: `const X = () =>` inside a component and used as `<X/>`; `useEffect` that
copies props to state; "Invalid hook call" history; observers on scroll panels whose
size they set.

## 4. Data fetching and request ordering

- List pages fetch imperatively from change and search handlers. No effect that reacts to
  table state; it races with page reset.
- Debounce search. Update the input immediately, fetch from the debounced value.
- Keep the search box in sync with its source of truth (usually the URL).
- Reset to page 1 in the same path that fetches.
- Requests that write the same state are ordered. Number each request; apply only answers
  newer than the last applied; a failed background request applies nothing.
- In long async flows, re-check after every `await` that the work is still wanted.
- Keep independent requests independent. Decide whether supporting data blocks first
  render or only a secondary action, and surface its failure on its own.
- Assume an API returns only requested fields. A new column needs a refetch.
- Unwrap object-shaped values before rendering.
- Know the query-string serialiser. Arrays may serialise to forms the backend drops. Never
  send an empty filter object. Never send display-only keys.
- Writing filters to the URL preserves unrelated params. `history.replaceState` does not
  notify the router.
- Capture one live response and mock that exact shape.
- Read each mutation's full backend pipeline before building UI on it. Document every
  backend behaviour the UI assumes but nobody agreed.
- Permission-gated UI derives from user-wide permission state, not from page rows. It
  fails closed when permission cannot load.
- The UI is never the tenant or authorization boundary. Expect inaccessible records as
  "not found".

Red flags: `useEffect(() => fetch(...), [page, sort, search])` on list pages; no abort or
sequence guard on refresh; fetch per keystroke; permissions inferred from a populated
field.

## 5. Lifecycle states

- Request state is separate from data. Never infer loading from an empty or falsy
  payload. Empty success and failure are terminal; loading stops.
- No endless spinners. No disabled control without a stated reason.
- Before building a stateful feature, write the matrix of entity states by surface: none,
  draft, saved with no results yet, active, paused, deleted with history, load error.
- Keep a setting and the results it produces apart, in data and in copy.
- Every state has a screen even when the design omits it. Every call to action is
  reachable in every state.
- Show values in the unit they are set in, for example one timezone everywhere.
- A loading boundary covers only unresolved UI. No skeleton over mounted chrome.
- Background refresh shows no skeleton and keeps the old data on failure.
- A disabled control has a tooltip on a wrapper saying why and how to enable it.
- Do not render controls that are not wired.
- Gate destructive actions on record state.

Red flags: `loading = !data`; `data.length === 0 ? <Spinner/>`; error text beside a
still-spinning control; global "loading" flag shared by unrelated requests.

## 6. Forms, wizards and browser APIs

- A migrated form keeps its validation. A mandatory field blocks save in the submit
  handler, with a message and a test.
- Save is enabled only when something changed. Compare a normalised fingerprint of what
  save would send.
- Wizards and agent-driven forms are pure state machines with unit tests.
- An unusable or no-op reply stays on the current step.
- Validate agent output. A partial or empty value never clears a required field.
- Every fresh start goes through one reset: abort in-flight work, new session id, clear
  every error.
- Each new action clears the previous action's error.
- Dates: compute defaults in local calendar time, never via `toISOString`. Freeze time in
  tests and assert local date strings.
- Repeated-row editors use one header row. Keep per-row labels in the DOM, visually hidden
  from the small breakpoint up.
- Radio-group arrow keys with nothing selected select index 0 first.
- Clipboard: await the native API before showing success; fall back to a temporary
  textarea; never show "Copied" when both failed.
- Blob download: click the anchor, then defer `URL.revokeObjectURL`, and always revoke.

Red flags: `new Date().toISOString().slice(0, 10)` for a local date; "Copied" toast set
before the promise resolves; Save always enabled on edit screens.

## 7. Routing and navigation

- In-app navigation uses the router with relative paths. No absolute host URLs and no
  `window.location` for in-app routes. Full-page loads drop in-memory state.
- Constrain route params to their real shape (for example digits). First-match and
  case-insensitive matching let `/x/:id` swallow sibling routes. Test the negative case.
- Specific paths before general ones. Catch-all last, with a test.
- One route table feeds both the page renderer and the nav highlighter.
- A nav item stays active for its whole route family.
- Every route declares its nav section explicitly.
- Keep route-level suspense fallbacks, with a test per route.
- Upgrade the router in phases behind a compatibility layer, never as a side effect.

Red flags: template-literal hostnames; `<a href="/in-app">`; a second path list in the
menu; unconstrained `:id` routes beside word routes.

## 8. Styling and design tokens

- Utilities over custom CSS. Custom CSS only for keyframes or third-party internals.
- Never hardcode or invent colours. Use semantic tokens chosen by role. A new token is a
  review item.
- Never borrow another component's scoped token because the value looks right today.
  Back it with a contract test.
- When a token changes, search for hardcoded equivalents.
- No new legacy CSS framework classes or jQuery. Migrate the parts you touch.
- Style third-party controls through their class API. Inline styles only for runtime
  values.
- A link that sets its own colour also sets it for `:focus`.
- Mobile first. One responsive DOM, never separate mobile and desktop trees.
- Utilities of equal specificity resolve by generated CSS order, not class-string order.
  Make conflicting properties conditional. Shared components emit no default for a
  property consumers own.
- Put secondary content in the component's slot, not a sibling with negative margins.
- No compensating positive and negative margins. Use container `gap`.
- Legacy selectors may outrank utilities. Use the important modifier and verify in a
  browser.
- An app-shell clipper needs a positioned ancestor, or absolute descendants (visually
  hidden text, live regions) add document height and a second scrollbar.
- Body scroll lock pads for the scrollbar width. Scroll panels use
  `scrollbar-gutter: stable`.
- Charts and self-sizing content need a definite container height, never `min-height`.
- Verify icon names exist in the installed set. One icon weight per screen. Match mock
  icons by glyph shape, not by name.
- `[Tailwind v4]` Prefix leads the class; important marker trails. Unlayered CSS beats
  layered CSS regardless of specificity. Without preflight, `divide-*` and borders need an
  explicit style. v3 names (`rounded`, `shadow`, `blur`, `ring`, `outline-none`) compile
  with different values. Scripted renames are not idempotent.

Red flags: `#hex`/`rgb()` in components; `focus:outline-none` with no focus ring;
`tw:hidden` mobile/desktop twins; `calc(100vh - Npx)` layouts; base `relative` plus
conditional `absolute`.

## 9. Visual fidelity

- Supplied mocks are acceptance criteria. Inspect every reference, scrolled view, step and
  state. Record geometry, spacing, type, colour, radii, icons and interaction states.
- Compare the real UI with each reference at the same viewport before handoff. Unit tests
  do not prove visual fidelity.
- Reuse a shared component only when its rendered result matches.
- Read a mock's script and state, not only its markup. A mock's limitation is not intent.
- When the design lacks a needed control, build it from shared chrome and agree the option
  before building.

## 10. Accessibility

- Semantic elements over clickable `div`s. Every input has a label. Every icon-only
  control has an accessible name.
- ARIA for a third-party control goes on its real focus target, not a wrapper.
- Everything interactive is keyboard-operable with a visible `:focus-visible` indicator
  that survives forced-colors mode.
- SVG `aria-labelledby` points at ids that exist with non-empty text. Images get real
  `alt`, or `alt=""` when nearby text says the same.
- Modals kept mounted through an exit animation: gate handlers on `isOpen`; set
  `pointer-events: none` while exiting; focus on the next frame from a ref; key initial
  focus on `isOpen`; trap focus; return focus on close.
- Decorative icons are `aria-hidden`. Non-submit buttons have `type="button"`.
- Clipped or collapsed controls leave the tab order and the accessibility tree.
- Full WCAG conformance needs manual assistive-technology testing. Say so in the report.

Red flags: `onClick` on `div`/`span` without role and key handling; `outline: none` with
no replacement; icon buttons without `aria-label`; modal with no focus management.

## 11. Internationalisation

- Every user-facing string goes through the translate function.
- Add new strings only to the source-locale catalogue.
- Reuse an existing key when only casing or punctuation differ.
- One whole sentence per key with positional placeholders. Never concatenate fragments.
  Placeholders hold data, not grammar.
- Never build a key at runtime. It cannot be extracted and may render "undefined".
- Shared components that translate their own props receive keys, not translated text.
- Catalogue edits preserve keys, placeholders, markup and encoding. Scripted JSON
  re-serialisation can silently drop duplicate keys.

Red flags: `translate(a + ' ' + b)`; template-literal keys; hardcoded English in JSX.

## 12. Charts, maps and print

- One colour source. Pick chart colours by semantic role.
- One helper for shared chart config across live, export and legacy renderers.
- A custom tile-provider URL loses library defaults. Set zoom, projection and attribution
  yourself, and keep contractual attribution in exports.
- Measurement-driven layout maths are pure functions over supplied geometry, so tests can
  inject numbers.
- Print: put side insets in content padding; declare `print-color-adjust` at the root;
  set the document title for the PDF filename; mark blocks breakable only when they cannot
  fit one page.

## 13. Security

- No unsanitised HTML (`dangerouslySetInnerHTML`, `innerHTML`, `{@html}`). Use a vetted
  sanitiser when unavoidable, and justify it.
- No `eval`, `new Function` or string `setTimeout` on input.
- Validate the scheme before setting `href`/`src` or redirecting from input. Block
  `javascript:`.
- External `target="_blank"` links carry `rel="noopener noreferrer"`.
- Treat the bundle as public. A build-time inlined value is world-readable whatever store
  it came from. Prove exposure with an anonymous request for a chunk.
- Key rule: if a key can be used away from the app to cost money or reputation, it never
  reaches the browser. Inject it at the edge or proxy it. Public client ids may be
  committed.
- Protection ladder, weakest first: build-time inlined; delivered at runtime from an
  authenticated config endpoint; injected at edge or backend. Only the last protects.
- Edge proxies gate on session, strip cookies and `Authorization`, inject the key from a
  secret store, and allowlist path segments.
- Never relax a global security header for one feature. Identify to the one third party
  server-side.
- CSP has no bare scheme sources such as `img-src https:`.
- No bearer tokens or credentials in client code. Render agent-generated HTML only in a
  sandboxed cross-origin frame.

Red flags: `process.env.*KEY*` or `DefinePlugin` with secrets; `Referrer-Policy` set to
`unsafe-url` or `no-referrer-when-downgrade`; CSP with `*` or bare `https:`; tokens in
`localStorage` without a threat note.

## 14. Performance

- No renders that trigger refetches. Prefer CSS-only responsiveness.
- Fetch shared metadata once per session.
- No observer or measurement feedback loops.
- Lazy-load heavy, rarely used modules. Lazy-loaded chart or plugin modules must not
  mutate global config that already-mounted instances read.
- Route-level code splitting with fallbacks scoped to unresolved UI.

## 15. Unit and component tests `[Jest/RTL]`

- Test first for bug fixes. Confirm the test fails for the intended reason before fixing.
- Drive UI with user-event, not `fireEvent`. Await every interaction.
- Fail the suite on any `console.error` or `console.warn`. Spy and assert expected logs.
- Fix `act()` warnings by awaiting a settled element, not with empty `act` blocks.
- Wait for the asserted end state inside `waitFor`, not just for the element to exist.
- For each request cover populated, empty and rejected outcomes. Assert loading stopped.
- Mock the real response shape and the real rejection shape.
- Race tests: deferred promises, settle the older one last, assert the newer answer
  survives. Cover late failure too.
- jsdom has no layout. A class assertion does not prove alignment or fit. Pin the
  mechanism in unit tests and measure geometry in a browser.
- Escape special characters in class selectors passed to `querySelector`.
- Third-party mocks forward only valid DOM props, give inputs ids for label association,
  and use the library's real roles.
- Moving tests updates `jest.mock()` path strings too. Refactor tools miss them.
- Contract tests for architecture rules: scoped tokens stay scoped, no nested components,
  every route has a fallback, catch-all is last.
- A runner crash with zero failures is not a pass.
- Never weaken a test to make a change pass.

Red flags: `await findBy...` then a synchronous class or value assertion; mocks with
invented fields; `fireEvent` everywhere; console noise in test output.

## 16. Component documentation

- New or materially changed shared components ship a story covering default, loading,
  error, empty and each mode.
- The stories glob includes the shared folder. The CSS pipeline is wired into the story
  build.
- Stories are named by capability, with generic sample data.

## 17. End-to-end tests `[Playwright]`

- One page object per page. Specs never inline locators.
- Page objects do interactions and waits only. No assertions in page objects or API
  helpers.
- Method names mirror user intent, one responsibility each.
- Each action method owns its network wait:
  `Promise.all([action, waitForResponse(url && method && ok)])`.
- Selector priority: test id, role, label, text, legacy id.
- Preserve `data-testid`s on refactor. Expose them as props on extracted components.
- Create prerequisites through API helpers. UI is for the action under test. Helpers
  throw on non-OK with the body and fill every default.
- Readable unique data: `<subject>-<context>-<word>-<random6>`.
- One custom test entry point re-exports `test`/`expect` with fixtures.
- Auth is selected per test and the session cached per environment and role.
- No hardcoded URLs or database ids.
- Tag by criticality: smoke, regression, quarantined flaky, api.
- API contract specs stay separate from setup helpers.

Red flags: `waitForTimeout`; `page.locator` in specs; UI-driven setup for every test;
status-only response filters.

## 18. Review gates

- Review the full diff against the merge base, plus uncommitted changes. Separate
  incidental churn.
- For shared code, list every consumer and compare inputs, outputs, defaults, error
  behaviour and payloads.
- Search for behaviour siblings, not only symbol references: legacy and modern, live and
  export, alternate renderers.
- After fixing a finding, search for every place with the same shape.
- Visual changes need browser evidence. Data routing needs network evidence.
- Run tests, type check, lint and a production build when config, deps or styling
  changed.
- CI gates are defined in workflow files. Treat them as authoritative.

## 19. Dependencies and build

- New dependencies pass an audit, are checked for typosquats, and are pinned.
- Prefer headless, themeable libraries. Reject ones that need jQuery or ship their own
  CSS framework.
- Replace unmaintained small dependencies with local modules that keep the contract.
- On a major upgrade, list breaking API, ARIA and behaviour changes, and update mocks in
  the same change.
- Do not run `.ts` through a TSX-mode loader; generic arrows parse as JSX and only the
  production build breaks.
- Type-check every source file, including stories.
- Prefer the project's task-runner targets over raw scripts.
