# @iris-ui-kit/vue

## 0.4.1

### Patch Changes

- Updated dependencies
  - @iris-ui-kit/tokens@0.3.2
  - @iris-ui-kit/skins@0.1.4
  - @iris-ui-kit/theme@0.3.4

## 0.4.0

### Minor Changes

- 598ebee: Move heavy surfaces to `@iris-ui-kit/<framework>/<component>` sub-paths.

  `IrisAdminLayout`, `IrisAdminBreadcrumb`, `IrisAdminTabs`, `useAdminPreferences`
  and the admin preference types moved to `/admin`; `IrisCascader`,
  `IrisColorPicker` and `IrisMonthPicker` moved to `/cascader`, `/color-picker`
  and `/month-picker`; `IrisTransfer`, `IrisCommandPalette`, `IrisTreeSelect`,
  `IrisCarousel`, `IrisMentions`, `IrisTour`, `IrisMasonry` and `IrisWatermark`
  moved to their matching sub-paths. `IrisTable` and its table types now live at
  `/table` only. None are re-exported from the barrel any more.

  ```diff
  -import { IrisAdminLayout } from '@iris-ui-kit/react'
  +import { IrisAdminLayout } from '@iris-ui-kit/react/admin'
  ```

  This keeps the convenience barrel from paying the admin bundle cost for pages
  that never render the admin shell. The registry templates and `plugin-admin`
  have been migrated; consumers must update their imports when upgrading.

- 598ebee: Add a managed `viewport` scroll surface to `IrisTable` in all four adapters.

  `viewport: { height?, minHeight?, maxHeight? }` turns the table root into one
  bounded vertical scroll owner (`overflow: auto`, numbers become px, CSS length
  strings pass through) and marks it with `data-iris-viewport`. Loading, empty and
  error rows therefore share the same sized surface as data, and pinned columns
  stick against the root scroller itself. Defaults off; when `virtualScroll` is
  set the virtual scroller already owns the height and the option is ignored, so
  the two height owners can never compete.

  The same release adds `stickyHeader` / `stickyFooter`. Each pins the corresponding
  row to the table's scroll surface (header `top: 0`, summary `bottom: 0`) with a
  surface background and z-index above pinned cells, so the identity columns and
  the header/footer stay visible together. Both default off.

### Patch Changes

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

- 598ebee: Stop bundling `@floating-ui/dom` into the adapter output.

  It is already a runtime `dependencies` entry, so consumers resolve it once
  instead of receiving a second copy inside every adapter entry (~48KB raw /
  ~13KB gzip per package). No API or import-path change.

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

- Updated dependencies [598ebee]
- Updated dependencies [598ebee]
- Updated dependencies [21bb441]
- Updated dependencies [598ebee]
  - @iris-ui-kit/core@0.3.0
  - @iris-ui-kit/icons@0.4.0
  - @iris-ui-kit/skins@0.1.3
  - @iris-ui-kit/theme@0.3.3

## 0.3.0

### Minor Changes

- 250484b: Add the searchable, categorized `IrisIconPicker` to all four framework adapters, with semantic-name helpers and localized default labels. Add an optional Iconify JSON provider that converts a restricted, validated SVG subset—including safe nested groups, gradients, clip paths, and masks—into structured icons. Export `normalizeIconNodes` to sanitize and bound custom icon trees before rendering, including cyclic nodes, unsafe tags, event attributes, and external paint URLs.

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
- 586d8d0: Align menu-item dismissal across adapters with `closeOnSelect` and honor canceled selections.
- 586d8d0: Align menu dismissal, Tree data-state and selection, Vue List controlled/uncontrolled behavior, and Svelte ColorPicker change callbacks across adapters.
- d6abe3e: Add nested admin-tab context actions with configurable keyboard shortcuts and show a grab/grabbing cursor for sortable lists.
- 3f520b0: Honor modal/popover tokens so nested Vue dialogs and popovers layer above their parent overlay.
- Keep interactive Toast descendants' native clicks and share pointer/item ownership,
  cancellation, lost-capture, replacement, and cleanup policy across all four adapters.
  Preserve the strict 80px swipe threshold and fit Toast boxes without a host CSS reset.
  Respect caller viewport style priority, including Svelte CSS strings.
- 1a1f48f: Fix SSR-stable component IDs, defer persisted-view and clock reads until mount, and align keyboard-accessible cascaders, splitters, and resizers across adapters.
- b333f4e: Preserve admin-tab click navigation when sortable tabs are enabled by delaying pointer capture until a drag actually starts.
- 625c495: Add visible hover feedback to admin-tab context-menu actions.
- Compact published JavaScript without identifier mangling, retaining function/class names, directives, source maps, and consumer-facing PURE annotations. Preserve single-icon and single-Vue-export tree-shaking instead of stripping purity metadata during build minification.
- Updated dependencies [c154245]
- Updated dependencies [250484b]
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies [0b0d23f]
- Updated dependencies
- Updated dependencies [1a1f48f]
- Updated dependencies
  - @iris-ui-kit/core@0.2.7
  - @iris-ui-kit/tokens@0.3.1
  - @iris-ui-kit/icons@0.3.0
  - @iris-ui-kit/skins@0.1.2
  - @iris-ui-kit/theme@0.3.2

## 0.2.52

### Patch Changes

- Add visible hover feedback to admin-tab context-menu actions.

## 0.2.51

### Patch Changes

- Add nested admin-tab context actions with configurable keyboard shortcuts and show a grab/grabbing cursor for sortable lists.

## 0.2.50

### Patch Changes

- Preserve admin-tab click navigation when sortable tabs are enabled by delaying pointer capture until a drag actually starts.

## 0.2.49

### Patch Changes

- Rework sortable drag feedback to use a SortableJS-style FLIP preview so variable-width tabs and interrupted drags animate from their current visual positions.

## 0.2.48

### Patch Changes

- Add a cursor-anchored, localized context menu to admin tabs with refresh and close actions.

## 0.2.46

### Patch Changes

- Add an independent scrolling main region for fixed tabs so the tab chrome stays outside content while a non-fixed header can scroll away.

## 0.2.45

### Patch Changes

- Render fixed admin tabs in the header chrome, outside the scrollable main region, while keeping non-fixed tabs in the content scroll region.

## 0.2.44

### Patch Changes

- Localize table, admin shell, skeleton, tree, and carousel accessibility chrome with reactive locale switching while preserving explicit labels.

### Updated dependencies

- @iris-ui-kit/core@0.2.6

## 0.2.43

### Patch Changes

- Add a month-only picker with a localized twelve-month grid, year navigation, month-precision bounds, and normalized local-time Date values across all framework adapters.
- Updated dependencies
  - @iris-ui-kit/core@0.2.5

## 0.2.42

### Patch Changes

- Align the Vue adapter with `@iris-ui-kit/core@0.2.4` so virtualized table headers and pinned columns ship with a resolvable runtime dependency.

## 0.2.41

### Patch Changes

- 4220f70: Render virtualized table headers inside the body scroll viewport so pinned headers and cells stay aligned without a second horizontal scrollbar.
- 8579e0d: Fix Popover dismissal for teleported descendant Dialog and Popover surfaces.

## 0.2.29

### Patch Changes

- dda2643: feat(cascader): 四框架 IrisCascader 新增 opt-in `virtual` prop
  - `virtual`（默认 `false`）开启后，每个打开的列经框架 `IrisVirtualScroll` 桥由 core `createVirtualizer` 窗口化渲染——10k 选项列只挂载 ≤ 20 行 DOM，spacer 高度 = count × 行高
  - 固定确定性尺寸（零旋钮）：视口 240px（即现有 maxHeight）、行高按 size（sm 28 / md 34 / lg 40，solid 无 size 恒 34）、buffer 4
  - react/solid 桥新增可透传 `role`（solid 补 `[key: string]: unknown` + rest 转发到滚动容器）；vue/svelte 桥经 attrs/rest 原样透传，零桥改动
  - 默认关闭：`virtual=false` 与改动前逐字节一致，四框架既有 cascader 测试零改动全绿
  - 零新增导出、零 core 改动、零新依赖 ⇒ manifest/llms.txt 不变

- dda2643: feat(transfer): 四框架 IrisTransfer 新增 opt-in `virtual` prop（双面板窗口化）
  - `virtual?: IrisTransferVirtualOptions { itemHeight; height?; buffer? }`（镜像 `IrisTableVirtualOptions`），开启后两个面板列表经各框架 `IrisVirtualScroll` 桥由 core `createVirtualizer` 窗口化渲染——10k 选项只挂载 ≤ 11 行 DOM，spacer 高度 = count × 行高
  - `height` 默认 200（svelte 240，即其面板现有 max-height）；滚动容器保持 `flex:1` + `maxHeight` + content-box，与现有 ul/div 面板布局一致
  - 行渲染共享：react/vue 虚拟路径行标签为 `div`（`li` 入 div 会破坏 HTML 合法性），solid 保留 `role="option"` + `aria-selected`（`li`/`div` 双拼），svelte 保留 `<label>` 行（`row` snippet 双路径复用）
  - 空态、搜索过滤、全面板计数头、禁用项、value-keyed 选择（窗口化不丢勾选）在虚拟路径下行为不变；`data-iris-transfer-list` 经 rest/attrs 落到虚拟滚动根（react/vue）
  - 默认关闭：不传 `virtual` 与改动前逐字节一致，四框架既有 transfer 测试零改动全绿（新增 V1–V7 验收 × 4 框架：窗口挂载/jsdom 缓冲窗/滚动驱动窗口至第 9993 项/移动/空态/搜索计数/禁用）
  - 新增导出 `IrisTransferVirtualOptions`（四 barrel）⇒ manifest/llms.txt 与 docs components.md 已重新生成；零 core 改动、零新依赖

## 0.2.21

### Patch Changes

- Updated dependencies [267713a]
- Updated dependencies [a5a34d9]
  - @iris-ui-kit/tokens@0.3.0
  - @iris-ui-kit/theme@0.3.0
  - @iris-ui-kit/skins@0.1.1

## 0.2.13

### Patch Changes

- Reverse navigation branch arrows with a reduced-motion-aware transition while
  the item is active, on the active route trail, hovered, or visibly expanded.

## 0.2.12

### Patch Changes

- Use the dedicated surface-hover token for navigation items so hover feedback
  remains visible inside sidebars and horizontal menu flyouts.

## 0.2.11

### Patch Changes

- Publish workspace dependencies with registry-resolvable versions so the
  Popover trigger fix can be installed by external applications.

## 0.2.10

### Patch Changes

- Resolve Vue component triggers used through `IrisPopoverTrigger asChild` to
  their root HTML element so floating placement, outside dismissal, and focus
  restoration operate on a valid DOM reference.

## 0.2.9

### Patch Changes

- Preserve strict controlled-state semantics for cascading tree-table selection
  when a parent rejects an emitted selection update.

## 0.2.8

### Patch Changes

- Add opt-in cascading selection to tree tables, including collapsed
  descendants, indeterminate parent rows, and complete-tree select-all.

## 0.2.7

### Patch Changes

- Close horizontal navigation flyouts after a leaf is selected.
- Keep top-level horizontal branch arrows pointing down while nested branch
  arrows point right into right-side flyouts.
- Normalize horizontal flyout row indentation so nested items use the full row.

## 0.2.6

### Patch Changes

- Render horizontal navigation subtrees before interaction so pointer hover and
  keyboard focus can reveal them without a preparatory click.
- Keep the horizontal trigger and its submenu pointer-contiguous, and use
  orientation-specific branch arrows: down in horizontal menus and right in
  vertical sidebars.

## 0.2.5

### Patch Changes

- Keep `IrisNavMenu`'s exact active item distinct from expanded branches by
  exposing active ancestors through `data-active-trail`.
- Scope navigation hover presentation to the item actually under the pointer.

## 0.2.4

### Patch Changes

- Keep the displayed text of controlled `IrisNumberInput` instances in sync
  when `modelValue` is populated or cleared after mount.

## 0.2.3

### Patch Changes

- Move the default `IrisTabsList` and `IrisTabsTrigger` presentation from
  component-authored inline styles to low-specificity Iris classes. Consumer
  classes can now place the active indicator on the top edge without
  `!important`, while explicitly supplied `style` attributes still pass
  through.

## 0.2.2

### Patch Changes

- Add `header.<key>` slots to `IrisTable`, including grouped headers, so
  consumers can render semantic header content without replacing the table.
- Add the `rowDblclick(row, index)` event to normal, tree, and virtualized table
  rows.

## 0.2.1

### Patch Changes

- Fix teleported popover content so VNodes carrying template refs are created
  inside the component render pass. Controlled `IrisSelect` instances can now
  close after selection without Vue `refs`/`parentNode` runtime crashes.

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

### Patch Changes

- Updated dependencies [38f5b85]
  - @iris-ui-kit/core@0.2.0
  - @iris-ui-kit/tokens@0.2.0
  - @iris-ui-kit/theme@0.2.0
  - @iris-ui-kit/skins@0.1.0
  - @iris-ui-kit/icons@0.2.0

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

### Patch Changes

- Updated dependencies [91ca7ec]
- Updated dependencies [67e1e2e]
  - @iris-ui-kit/core@0.1.0
  - @iris-ui-kit/tokens@0.1.0
  - @iris-ui-kit/theme@0.1.0
  - @iris-ui-kit/icons@0.1.0
  - @iris-ui-kit/skins@0.0.1
