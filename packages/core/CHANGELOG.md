# @iris-ui-kit/core

## 0.3.0

### Minor Changes

- 598ebee: Split the core barrel into a small base plus domain sub-paths.

  The base `@iris-ui-kit/core` entry now only carries always-needed primitives
  (store, machine, path, i18n, locale, color, date, schema/state, progress, mask,
  floating/hover/dismiss/long-press, menu direction, media query, recent filters).
  Everything else moved to explicit entries:

  - `@iris-ui-kit/core/table`
  - `@iris-ui-kit/core/grid`
  - `@iris-ui-kit/core/form`
  - `@iris-ui-kit/core/data`
  - `@iris-ui-kit/core/admin`
  - `@iris-ui-kit/core/viz`
  - `@iris-ui-kit/core/io`
  - `@iris-ui-kit/core/advanced`

  This keeps `import { createStore } from '@iris-ui-kit/core'` at ~15KB gzip
  instead of ~95KB. Consumers must update imports for symbols that moved; the
  adapter packages have already been migrated internally. 0.x minor is the
  breaking-change channel here.

- 21bb441: Add the opt-in `@iris-ui-kit/core/owned-notifications` entry with
  `createOwnedNotificationCenter()`: frozen readonly views, current-snapshot
  wake-ups for generic framework bridges, bounded import/export and rejection
  instead of eviction. The legacy `./notifications` factory keeps its writable
  `store`, copying `list()` and defaults unchanged; no automatic engine selection
  and no default-consumer migration. This entry is candidate work for the next
  approved minor line and is not part of the prepared core 0.2.7 release.

### Patch Changes

- 598ebee: Keep pinned columns stable while a table is scrolled horizontally.

  - Rows (header, body, summary, footer, group and detail rows) now span the full
    column-track width (`max-content` with `min-width: 100%`). Previously the row
    box was only as wide as the viewport, so a sticky column was clamped by that
    box near either scroll edge and left/right pinned columns could overlap.
  - When at least one leaf column is pinned left, the leading utility tracks
    (row drag, sequence, detail, selection) are now sticky in render order too.
    They already consumed the pinned offset, but were not themselves pinned, so
    scrolling left a blank gap before the first pinned column. With no
    left-pinned leaf nothing becomes sticky.
  - Core exports `computePinnedLeadingTrackOffsets` as the single offset source;
    the four adapters only bridge it into their row styles.

## 0.2.7

### Patch Changes

- c154245: Fix five defects found by running the gates on a real machine, plus wire pbatch
  (ai-batch-runner) into the repo.

  - `createDataSource` published the loaded rows **twice** on every load:
    `reapplyPendingOptimistic` wrote back the snapshot the caller had just
    published even when no optimistic layer was pending. The duplicate emission
    cost an extra render in all four adapters and defeated React's referential
    bail-out. The optimistic-layer arithmetic now lives in
    `data-source-optimistic.ts` (pure, framework-agnostic) and skips the redundant
    write.
  - `plugin-admin`: a client-side delete located its row by object identity
    (`clientRows.indexOf(current)`) while the resource publishes _clones_, so
    `indexOf` was always `-1` and the delete silently removed nothing. Deletion
    now matches on the row key, like the update path already did.
  - `@iris-ui-kit/tokens`: add `iris.radius.full` (pill radius). `IrisIconPicker`
    referenced `--iris-radius-full` in all four adapters while no theme defined it.
  - `MonthPicker`: the year header was styled in React/Vue but unstyled in
    Solid/Svelte, so the same control rendered at a different size per framework.
  - `@iris-ui-kit/plugin-locale-zh`: add the 16 `iconPicker.*` translations that
    `IrisIconPicker` introduced; the "no English fallback" guard was red.

  Engineering: `scripts/lib/run-pnpm.mjs` no longer hands pnpm's native binary to
  `node` (that produced a `SyntaxError` and a non-zero status indistinguishable
  from a real gate failure, breaking `check:manifest`, `check:docs-reference` and
  the four SSR production-route suites on macOS); `check-doc-facts --write` now
  actually rewrites the counts line it claims to rewrite; `pnpm test:scripts`
  covers the launcher and runs in CI.

- 250484b: Add the searchable, categorized `IrisIconPicker` to all four framework adapters, with semantic-name helpers and localized default labels. Add an optional Iconify JSON provider that converts a restricted, validated SVG subset—including safe nested groups, gradients, clip paths, and masks—into structured icons. Export `normalizeIconNodes` to sanitize and bound custom icon trees before rendering, including cyclic nodes, unsafe tags, event attributes, and external paint URLs.
- Publish a coherent public graph after the shared layout/size/Toast and bounded SVG
  security fixes. Rebuild every public package and resolve production workspace
  dependencies to matching concrete versions. Advance otherwise unchanged package
  versions when their packaged dependency manifests or generated public contracts
  change; never replace an immutable existing artifact. Keep the native dev TLS
  certificate helper private. The explicitly authorized core/icons size rebaseline
  retains finite 72/12KiB entry-gzip limits and the existing single-icon hard gate.
- Keep compacted variable declarations separate so Nitro automatic imports cannot
  inject a conflicting H3 `send` binding for the public icon. Retain names, arity,
  purity annotations, source maps, and the existing no-mangling policy.
- Add scoped, reactive component-size inheritance through IrisProvider across the four adapters, explicit control width/fullWidth APIs, whole NumberInput width floors and native Vue control ARIA forwarding. Add shared FormField label/control layout and DialogContent width presets, plus provider-aware NavMenu/AdminTabs density and arbitrary-depth logical indentation. Keep explicit sizes and custom host styles authoritative. Keep tab overflow inside scroll regions in grid/flex parents, allow enlarged stepper text to grow, and prevent toast swipe pointer capture from stealing dismiss/action-button clicks. Publication remains conditional on the full release gates.
- Keep interactive Toast descendants' native clicks and share pointer/item ownership,
  cancellation, lost-capture, replacement, and cleanup policy across all four adapters.
  Preserve the strict 80px swipe threshold and fit Toast boxes without a host CSS reset.
  Respect caller viewport style priority, including Svelte CSS strings.
- 0b0d23f: Propagate AbortSignals through cached, resilient, resource, and Admin fetchers so owner teardown can cancel foreground and stale-while-revalidate requests.
- 1a1f48f: Fix SSR-stable component IDs, defer persisted-view and clock reads until mount, and align keyboard-accessible cascaders, splitters, and resizers across adapters.
- Compact published JavaScript without identifier mangling, retaining function/class names, directives, source maps, and consumer-facing PURE annotations. Preserve single-icon and single-Vue-export tree-shaking instead of stripping purity metadata during build minification.

## 0.2.6

### Patch Changes

- Localize table, admin shell, skeleton, tree, and carousel accessibility chrome while preserving explicit labels and reactive locale switching across framework adapters.

## 0.2.5

### Patch Changes

- Add a month-only picker with a localized twelve-month grid, year navigation, month-precision bounds, and normalized local-time Date values across all framework adapters.

## 0.2.4

### Patch Changes

- Publish the current grid entrypoint required by the Vue table adapter 0.2.42.

## 0.2.0

### Minor Changes

- 38f5b85: ### Data Resilience Layer (all 9 primitives wired into real consumers)
  - `createDisposableScope` integrated into `createAsyncResource` — controllers now extend `Disposable` with proper lifecycle teardown
  - `createResilientFetcher` composed of query cache + circuit breaker + rate limiter, wired into `createDataSource` via optional `resilient` config
  - `createOutbox` (offline mutation queue) integrated into `createDataSource` via optional `outbox` config − at-least-once, in-order delivery
  - `createReconnectingSource` demonstrated in CMS realtime page + Desktop OS process monitor (all 4 frameworks)
  - `createResourceController` extended with `resilient` pass-through option

  ### React: All 87 primitive components now forward `...rest`

  Every Iris React component now correctly spreads `...rest` props to its root DOM element, ensuring `aria-*`, `data-*`, and other unlisted HTML attributes are forwarded.

  ### Cross-framework hooks (React/Vue/Solid/Svelte)
  - `useReconnectingSource` / `toReconnectingSource` — realtime subscription with exponential-backoff reconnection
  - `useDisposableScope` / `toDisposableScope` — automatic cleanup lifecycle management
  - `useResilientFetcher` (React) — hardened async fetcher with cache + breaker + limiter

  ### Icons: All 90+ icons now individually tree-shakeable

  Previously only ~20 icons had named exports. Now `chevronDown`, `edit`, `trash`, `user`, `settings`, `calendar`, `bell`, `star`, `heart` and 70+ more are individually exportable.

  ### Cross-framework CMS demos
  - Form Builder (`@iris-ui-kit/plugin-form-builder`) demo added to all 4 CMS apps (React/Vue/Solid/Svelte)
  - Realtime data page (`createReconnectingSource`) in CMS React
  - ProTable CRUD demo in CMS React
  - Markdown documentation page in CMS React
  - Chinese i18n (`@iris-ui-kit/plugin-locale-zh`) enabled in CMS React with `locale="zh-CN"`

  ### Desktop OS enhancements
  - Real-time process monitor (`createReconnectingSource` + `createDisposableScope`) added to all 4 desktop shells (React/Vue/Solid/Svelte)
  - Data app now shows live connection status with automatic reconnection

  ### Documentation site
  - 6 comprehensive guides (Getting started, Theming, Data & Resilience, Plugin Development, AI-native, Cross-platform)
  - i18n support: English + Simplified Chinese (zh-CN) with full language switching
  - Interactive component explorer with 4-framework live preview
  - Full README rewrite reflecting current 25-package ecosystem

  ### Plugin ecosystem: all 12 plugins now have live demos

  Every plugin is demonstrated in either the Playground (21 sections) or CMS apps:
  - `plugin-form-builder`, `plugin-pro-table` — CMS demos
  - `plugin-charts`, `plugin-calendar`, `plugin-markdown` — Playground sections
  - `plugin-query-builder`, `plugin-kanban`, `plugin-editor` — Playground sections
  - `plugin-dashboard`, `plugin-admin` — Playground sections
  - `plugin-notifications` — integrated into all CMS apps
  - `plugin-locale-zh` — CMS i18n + docs site

  ### MCP server: 10 tools

  Added `get_architecture` tool returning layer model, resilience primitives, plugin ecosystem, and design tokens in a single call — 9 previous tools already existed (list, search, get-api, scaffold, generate-view, generate-test, suggest, validate).

  ### ESLint plugin: 4 rules

  Added `no-legacy-tone` rule detecting `tone="error"` (should be `"danger"`) alongside existing `no-internal-import`, `use-iris-provider`, and `plugin-needs-registration` rules.

  ### E2E testing

  Added Playwright E2E tests for Form Builder and Realtime pages alongside existing smoke and visual regression tests (3 screenshot baselines).

## 0.1.0

### Minor Changes

- 91ca7ec: First public release of Iris UI — a token-driven, cross-framework (React 18 + Vue 3) component library.
  - 5-layer architecture (Theme → Meta Primitives → Composite → Layouts → System Skeletons) plus an orthogonal Behaviors layer, with full React⇔Vue parity (96 components).
  - Six framework-agnostic engines in `@iris-ui-kit/core`: state machines, form orchestration, i18n, virtualization windowing, async resources, and server-side pagination — each with thin dual-adapter bridges.
  - Production-readiness: SSR-safe IDs + render smoke tests, axe-core accessibility gate, i18n (Intl + overridable copy), reduced-motion / color-scheme / RTL theme foundations, variable-height virtualization, a machine-readable manifest (`llms.txt`), and a bundle-size budget.

- 67e1e2e: ### Cross-framework behavior contracts
  Added Select, Menu, Alert, Banner, SplitButton, and Form contract scenarios across all 4 frameworks (37 scenarios, 148 tests). These shared scenarios verify identical overlay lifecycle, form validation, and interaction behavior across React, Vue, Solid, and Svelte.

  ### Column virtualization (pro-table)

  Wired applyColumnWindow into all 4 framework adapters. When columnVirtualized is enabled, only viewport-visible columns are rendered in the tbody, with the table offset via marginLeft to preserve scroll position.

  ### Editor plugin

  IrisCodeEditor now supports completions (autocomplete via @codemirror/autocomplete) and diff view (base prop with LCS-based change decorations).

  ### CMS demos

  All 4 CMS apps (React, Vue, Solid, Svelte) now have auth + login + RBAC menu filtering + notifications plugin integration. React and Vue also have CommandPalette with keyboard shortcut.

  ### Portal control

  Added portalTarget/teleport props to Svelte Select/Menu and Vue Select, allowing inline rendering for testing and controlled environments.

  ### CI instrumentation

  Added bench, size, arch-check, RSC, and format checks to CI workflow.
