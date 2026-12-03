#!/usr/bin/env node
/* global console */
// Bundle-size budget gate (ROADMAP #5). Gzips each library's built ESM entry
// (or its reachable chunk graph, see entryGraphGzipKb) and fails if it exceeds
// its budget — a tripwire against the "components keep
// getting fatter" regression. Zero dependencies (node:zlib); run after build:
//
//   pnpm turbo run build && pnpm size
//
// Budgets are gzipped KB of dist/index.js, set with headroom above the current
// size. Raise a budget deliberately (in a reviewed commit) when a real feature
// grows a package — that visibility is the point.
import { gzipSync } from 'node:zlib'
import {
  readFileSync,
  writeFileSync,
  existsSync,
  mkdtempSync,
  rmSync,
  readdirSync,
  statSync,
} from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { dirname, join } from 'node:path'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
import { Buffer } from 'node:buffer'
import process from 'node:process'
import { findEsbuild } from './lib/esbuild-binary.mjs'

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..')
const UPDATE_BASELINE = process.argv.includes('--update-baseline')
const KB = 1024

/** Gzipped-KB budget per package entry. */
const BUDGETS = {
  // Bumped 13→14 (R33): the dir-3 a11y/i18n sweep adds component-facing default
  // copy to defaultMessages (calendar/select/table/commandPalette/alert/banner/
  // chip/toast …) so labels are localizable via t(). Real feature surface, not
  // drift; headroom left for the remaining keys in the sweep.
  // Bumped 14→15 (R45): admin/errorBoundary i18n keys + the dir-1 data engine
  // additions (memoized filterSort, debounce, aggregate/summarize/groupRows).
  // Genuine shared logic — core is the framework-agnostic logic home by design.
  // Bumped 15→16 (R54): more dir-1 engine material (subscribeWith, 2D virtual
  // primitive, nextGridCell grid-roving) + plugin dependency-ordering topo sort.
  // Bumped 16→18 (R69): the dir-1 keystone — createDataSource (the unified data
  // engine: multi-sort, typed filters, paged+infinite, per-row pending/error,
  // optimistic mutate) + createCellEdit + column accessors. The convergence
  // round (pro-table/resource → createDataSource) is expected to reclaim some of
  // this by replacing their duplicated logic with thin wrappers.
  // Bumped 18→21 (v3 R10): createVirtualizer — the stateful measurement-feedback
  // virtualizer (keyed measured-size cache + a Fenwick/BIT tree for O(log n)
  // incremental offsets and lower-bound, scroll-anchoring, scrollToIndex). This
  // is the scale engine that removes the flagship grid's 100k-row cliff; the
  // Fenwick math is the bytes. Wiring it into pro-table/base Table (R12/R13) is
  // expected to reclaim some by deleting their bespoke row rendering.
  // Bumped 21→23 (v3 R11): createColumnState — the resize/pin/reorder/visibility
  // controller that defines an enterprise grid, sunk to core so the 4 adapters +
  // pro-table share one implementation instead of re-coding drag-reorder each.
  // Bumped 23→24 (v3 R19): the nested-path form engine — path.ts (parse/format/
  // get/set with structural sharing + rekeyByArrayMutation) plus the form
  // setters keying errors/touched/dirty/validating by full path and the array
  // helpers re-keying per-element state across insert/remove/move/swap. This is
  // the table-stakes capability that unblocks plugin-form-builder array/sub-form
  // field types; ~1.4KB for a genuinely new engine, not drift.
  // Bumped 24→25: Direction-4 statechart-timing primitives sunk to core —
  // createAutoDismiss (Toast auto-dismiss on the after-machine, replacing 4 hand-
  // rolled setTimeout maps) + createLongPress (press-hold gesture) + machine
  // Scheduler.now() + createColumnState pinned state. ~0.9KB of genuinely new
  // framework-agnostic timing/column logic, not drift.
  // Bumped 25→28 (2026-07-12): Plugin Token & Store Namespace Isolation —
  // namespaceTokenKey, namespaceStoreKey, validateNamespace,
  // detectNamespaceConflicts, createNamespacedRegistry helper functions,
  // IrisPlugin.namespace field, PluginRegistry.readStore method, plus
  // namespace-aware registry wrapping in runPlugins. ~3KB of genuinely new
  // plugin isolation logic.
  // Bumped 28→33 (2026-07-17): createGroupedView — a new independent
  // data-view controller (group-by-key + expand/collapse + per-group
  // aggregate sum/avg/min/max/count), sunk to core so all 4 adapters share
  // one implementation. ~4KB of genuinely new engine, not drift.
  // Bumped 33→35 (2026-07-27): shared admin preferences, flat-nav tree/path
  // matching, and the host-aware browser download fallback now live in core
  // instead of being reimplemented by each framework adapter.
  // Bumped tokens 2→3, icons 4→6 (2026-07-02): tokens gained new semantic
  // slots (danger/muted/surface/primary variants, font family/mono/size scale,
  // masonry/breadcrumb gap) and icons grew from a handful of seed glyphs to a
  // Feather-style set (navigation/actions/status/files coverage) —
  // real surface growth the components now consume, not drift.
  // Bumped icons 6→7 (2026-07-27): the renderer now rejects unsafe SVG tags
  // and attributes and escapes XML text/attribute values. This is deliberate
  // security logic on the public SSR renderer, not accidental icon-data drift.
  // Bumped 35→36 (2026-08-08): createCalendarNav — the month-view calendar
  // keyboard-roving controller sunk to core (composes nextGridCell + date
  // math), replacing the four adapters' duplicated 8-case switches. Genuine
  // shared logic (A-core); the adapters each LOSE their switch (~30 lines), so
  // the net repo size is flat-to-down — measured +0.5KB gzip on core itself.
  // Bumped 36→52 (2026-08-19): the completed grid convergence rounds added
  // the shared form/data-view/window/controller surface and the four table
  // bridges now consume it. The measured barrel is 49.2KB gzip; retain a
  // small reviewable headroom instead of leaving the release gate red.
  // Bumped 52→55 (2026-08-20): named table views/tabs with resilient
  // persistence and the shared pinned-boundary math are now public core
  // primitives consumed by all four Grid bridges. The measured barrel is
  // 53.7KB gzip; retain reviewable headroom for the new contract.
  // Maintainer-authorized release rebaseline (2026-10-09): retain the shared
  // grid/data/size/layout/Toast contracts; 69,881B measured, 3,847B headroom.
  // Not all historical growth is attributable to the current Toast change.
  // Entry gzip measurement and all other limits stay unchanged.
  // See docs/RELEASE_SIZE_BUDGET.md for scope and authorization.
  core: 72,
  // Bumped 3→4 (2026-08-07): font.size 9 档刻度 + space 4pt + control.height +
  // foreground/floating/backdrop 语义 token 家族（设计系统统一 + 美学评审）。
  tokens: 4,
  theme: 3.5,
  skins: 5,
  // Same explicit disposition: preserve bounded SVG/reference validation,
  // renderer/provider safety and public icon API; 11,723B + 565B headroom.
  icons: 12,
  // Bumped 80→160 (2026-08-19): grid parity rounds expanded the public
  // adapter barrel (table editing, export, range/presence state and shared
  // controller bridges). The measured barrel is 151.9KB gzip.
  // Bumped 160→161 (2026-08-22): the React Grid Core bridge now exposes the
  // complete rows/columns/selection/expansion/sort/filter/pagination surface
  // from the adapter barrel; measured 160.4KB gzip.
  react: 161,
  // Bumped 88→106 (2026-08-19): Vue grid parity and the shared table
  // controller bridge now ship in the barrel. The measured size is 100.5KB.
  // Bumped 106→110 (2026-08-20): named table views/tabs and pinned-boundary
  // drag rendering are now native Vue Grid capabilities. Measured size is
  // 108.7KB gzip with reviewable headroom.
  // Bumped 110→113 (2026-08-22): Vue now ships the complete thin Grid Core
  // bridge and IrisTable selection/expansion delegates to the shared instance;
  // measured barrel 111.4KB gzip.
  vue: 113,
  // Bumped 85→87 (v3 R10): the adapters re-export core's new createVirtualizer
  // through their barrel; react/vue had headroom, solid sat at the edge.
  // Bumped 87→90 (2026-07-17): IrisTree gained lazy-loaded children
  // (`loadChildren`, matching React/Vue's existing feature — closes a real
  // cross-framework parity gap) + the barrel now re-exports the new
  // useUndoStack/useGroupedView bridges. Genuine new surface, not drift.
  // Bumped 90→93 (2026-07-27): the shared table sort controller now has a
  // native Solid bridge, closing the final adapter gap for controlled/default
  // sort state. The measured +2.4KB is the new bridge, not incidental drift.
  // Bumped 93→94 (2026-08-08): IrisCascader gains an opt-in `virtual` prop
  // (per-column core-virtualizer windowing). The measured +0.4KB is the
  // cascader's windowed column branch + shared option renderer — the bridge
  // itself was already in the bundle.
  // Bumped 94→95 (2026-08-08): measured +0.2KB over 94 with the in-tree
  // virtual-prop work (cascader + combobox listbox windowing) — NOT the
  // calendar-nav sink (that change SHRINKS solid: measured −144B gzip by
  // deleting the adapter's 8-case switch). Deliberate headroom for the
  // accumulated virtual-prop surface; re-measured 94.4KB pre-calendar.
  // Bumped 95→115 (2026-08-19): Solid grid parity now includes the native
  // table controller/selection bridges. The measured barrel is 109.0KB.
  // Bumped 115→120 (2026-08-20): named table views/tabs and pinned-boundary
  // drag rendering are now native Solid Grid capabilities. Measured size is
  // 117.0KB gzip with reviewable headroom.
  solid: 120,
  svelte: 6,
  manifest: 2,
}

/**
 * Published ESM/Svelte payload budget for every optional plugin. A plugin is a
 * multi-entry package, so measuring only `dist/core/index.js` misses shared
 * chunks and framework renderers. We sum each unique published `.js`/`.svelte`
 * file once, excluding tests and source maps. This measures optional payload
 * growth without charging consumers who do not install the plugin.
 */
const PLUGIN_BUDGETS = {
  // Bumped 8→17 (2026-07-27): the former read-only schema table is now a
  // complete schema-driven admin runtime (validated schemas, client/server
  // query state, CRUD forms, permissions, custom actions and four adapters).
  // Self-externalizing the shared core reduced the measured payload from
  // 24.7KB to 16.1KB before this deliberate budget update.
  // Bumped 17→18 (2026-08-20): the four-framework admin editor was split into
  // reusable layout/section renderers; the published multi-entry payload now
  // measures 17.2KB gzip. Keep the small headroom explicit and reviewable.
  'plugin-admin': 18,
  'plugin-calendar': 11,
  // Bumped 11→25 (2026-07-27): donut, multi-line, stacked-bar, and shared
  // legend renderers expanded the public chart surface across four adapters.
  'plugin-charts': 25,
  'plugin-dashboard': 14,
  'plugin-editor': 9,
  'plugin-form-builder': 18,
  'plugin-kanban': 15,
  // Bumped 3→4 (2026-08-19): the locale package now carries the complete
  // grid/table message set; measured payload is 3.2KB gzip.
  'plugin-locale-zh': 4,
  'plugin-markdown': 12,
  'plugin-notifications': 9,
  'plugin-pro-table': 34,
  // Bumped 9→10 (2026-08-20): the Solid query builder now publishes recursive
  // group/rule renderers instead of a monolithic entry; measured payload is
  // 9.0KB gzip with a small rounding-safe margin.
  'plugin-query-builder': 10,
}

/**
 * A Svelte package is a directory of compiled modules/components rather than a
 * single barrel bundle. Keep a second, honest budget for the complete
 * publishable runtime surface; the tiny `dist/index.js` budget above still
 * catches accidental root-barrel coupling.
 */
const DIRECTORY_PAYLOAD_BUDGETS = {
  'svelte-published': {
    directory: join(repoRoot, 'packages', 'svelte', 'dist'),
    // Bumped 240→255 (2026-08-19): the completed Svelte grid/select parity
    // surface adds published component modules; measured payload is 244.7KB.
    // Bumped 255→268 (2026-08-20): the native Svelte table import-preview
    // bridge adds a CSV file-preview modal/controller to the published surface;
    // measured payload is 256.3KB, with reviewable headroom for the new files.
    // Bumped 268→274 (2026-08-22): Svelte now publishes the Grid Core bridge
    // and IrisTable selection/expansion delegation; measured payload 270.4KB.
    //
    // RED since the grid/table round: measured payload is 302.8KB (302.8 > 274).
    // Left unbumped on purpose — the same round also pushed core/react/vue/solid
    // and icons over budget, and a package-by-package bump would hide a single
    // decision. See docs/STATE.md “size 预算待维护者裁决” for the measurements
    // and the trim-vs-raise question.
    budgetKb: 274,
  },
}

const FORBIDDEN_ARTIFACT_DIRECTORY = /^(?:__tests__|__ssr__|fixtures?|test)$/i
const FORBIDDEN_ARTIFACT_FILE = /(?:\.test\.|(?:Harness|Probe|Demo|ThrowingChild)\.)/i

function publishedPayloadFiles(dir, files = []) {
  if (!existsSync(dir)) return files
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    const stat = statSync(path)
    if (stat.isDirectory()) publishedPayloadFiles(path, files)
    else if (
      (name.endsWith('.js') || name.endsWith('.svelte')) &&
      !name.endsWith('.test.js') &&
      !name.endsWith('.config.js')
    ) {
      files.push(path)
    }
  }
  return files
}

function forbiddenPublishedArtifacts(dir, violations = []) {
  if (!existsSync(dir)) return violations
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    const stat = statSync(path)
    if (stat.isDirectory()) {
      if (FORBIDDEN_ARTIFACT_DIRECTORY.test(name)) violations.push(path)
      else forbiddenPublishedArtifacts(path, violations)
    } else if (FORBIDDEN_ARTIFACT_FILE.test(name)) {
      violations.push(path)
    }
  }
  return violations
}

/**
 * Per-NAMED-EXPORT tree-shake cost table — the gzip cost a consumer ACTUALLY
 * pays to import a SINGLE symbol from an adapter barrel, which the whole-package
 * budget above is blind to. For each export we bundle a tiny entry that
 * re-exports ONLY that symbol (`export { X } from '@iris-ui-kit/react'`) with
 * esbuild's tree-shaking + minify, externalize the framework + sibling
 * `@iris-ui-kit/*` packages (so we measure the adapter's own payload, not React/Vue),
 * then gzip the result. The delta between a single export and its whole package
 * is the tree-shake-effectiveness signal: a cheap export tree-shakes cleanly; an
 * expensive one drags in a fat shared chunk and is the marker to split.
 *
 * The probe table remains advisory, but a workspace install must expose
 * esbuild from either pnpm's root shim or virtual-store shim. Missing tools are
 * reported explicitly instead of being silently mistaken for absent support.
 */
/**
 * Resolve a *runnable* esbuild once. The `node_modules/.bin/esbuild` shim is
 * not spawnable from Node under pnpm (Node ends up loading the platform
 * binary as JavaScript), which used to turn the enforced tree-shaking probe
 * into a false failure with a vague "esbuild unavailable" message.
 */
const ESBUILD = findEsbuild(repoRoot)
const ESBUILD_BIN = ESBUILD.bin

/** Externals so the probe measures the ADAPTER's payload, not its peer deps. */
const EXTERNALS = {
  react: ['react', 'react-dom', 'react/jsx-runtime', '@iris-ui-kit/*'],
  vue: ['vue', '@iris-ui-kit/*'],
  icons: [],
}

/**
 * Bundle a single re-exported symbol and return its gzipped KB, or null if the
 * dist entry / esbuild binary is missing or the bundle errors (advisory).
 */
function bundleExportGzipKb(pkg, exportName) {
  const entry = join(repoRoot, 'packages', pkg, 'dist', 'index.js')
  if (!existsSync(entry) || !ESBUILD_BIN) return null
  const dir = mkdtempSync(join(tmpdir(), 'iris-size-'))
  try {
    const src = join(dir, 'entry.js')
    writeFileSync(src, `export { ${exportName} } from ${JSON.stringify(entry)}\n`)
    const args = [
      src,
      '--bundle',
      '--format=esm',
      '--minify',
      '--tree-shaking=true',
      '--platform=browser',
      ...(EXTERNALS[pkg] ?? []).map((e) => `--external:${e}`),
    ]
    const out = execFileSync(ESBUILD_BIN, args, {
      encoding: 'buffer',
      stdio: ['ignore', 'pipe', 'ignore'],
    })
    return gzipSync(out).length / KB
  } catch {
    return null
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

/**
 * The representative export set. Each entry measures one named export from an
 * adapter barrel. `budgetKb` is advisory headroom (never fails the gate); the
 * committed baseline + printed Δ is the real regression signal.
 */
const EXPORT_PROBES = [
  { pkg: 'react', export: 'IrisButton', budgetKb: 30 },
  { pkg: 'react', export: 'useForm', budgetKb: 30 },
  { pkg: 'vue', export: 'IrisButton', budgetKb: 80 },
  { pkg: 'vue', export: 'useForm', budgetKb: 80 },
]

const IMPORT_PROBES = [
  // The whole-set cost: importing `defaultIcons` (what the Icon components use)
  // pulls every glyph. Bundled with esbuild tree-shaking + minify (icons has no
  // peer deps → no externals) so it is directly comparable to the single-icon
  // probe below. Falls back to a JSON gzip of the in-memory map if esbuild/dist
  // is unavailable (advisory — never fails the gate).
  {
    name: 'icons: import { defaultIcons } → whole set',
    budgetKb: 7,
    async measure() {
      const entry = join(repoRoot, 'packages/icons/dist/index.js')
      if (!existsSync(entry)) return null
      const mod = await import(pathToFileURL(entry).href)
      const map = mod.defaultIcons?.icons ?? {}
      const count = Object.keys(map).length
      const bundled = bundleExportGzipKb('icons', 'defaultIcons')
      if (bundled !== null) return { gzipKb: bundled, note: `${count} icons (whole set)` }
      const gzipKb = gzipSync(Buffer.from(JSON.stringify(map))).length / KB
      return { gzipKb, note: `${count} icons (whole set, JSON fallback)` }
    },
  },
  // The WIN: icons are now per-icon tree-shakeable named exports, so importing a
  // single glyph drops the `defaultIcons` aggregation + the default registry it
  // feeds. Bundle `import { chevronDown }` the SAME way (esbuild tree-shaking +
  // minify, no externals) and gzip it, then report its share of the whole-set
  // cost. (esbuild keeps the sibling icon-data literals because it won't prove
  // the readable node-constructor helper calls pure; bundlers that honor
  // `sideEffects:false` with deeper purity analysis shake those too — the data
  // is genuinely per-icon independent.) Advisory: skips if esbuild/dist missing.
  {
    name: 'icons: import { chevronDown } → tree-shaken',
    budgetKb: 1,
    enforce: true,
    async measure() {
      const gzipKb = bundleExportGzipKb('icons', 'chevronDown')
      if (gzipKb === null) return null
      const whole = current['probe:icons: import { defaultIcons } → whole set']
      const share = whole ? ` (${Math.round((gzipKb / whole) * 100)}% of the whole set)` : ''
      return { gzipKb, note: `single icon${share}` }
    },
  },
  // Per-named-export tree-shake probes, generated from EXPORT_PROBES. Each one
  // reports the single-export cost AND its share of the whole-package gzip.
  ...EXPORT_PROBES.map((p) => ({
    name: `${p.pkg}: import { ${p.export} } → tree-shaken`,
    budgetKb: p.budgetKb,
    async measure() {
      const gzipKb = bundleExportGzipKb(p.pkg, p.export)
      if (gzipKb === null) return null
      const whole = current[p.pkg]
      const share = whole
        ? ` (${Math.round((gzipKb / whole) * 100)}% of @iris-ui-kit/${p.pkg})`
        : ''
      return { gzipKb, note: `single-export bundle${share}` }
    },
  })),
]
/**
 * Peer externals for the entry-graph measurement below. The published
 * `dist/index.js` may re-export sibling chunks after a package splits its
 * entries; gzipping that one file would MISS the chunks a consumer actually
 * downloads. Bundling the entry with these peers external restores the real
 * cost while keeping the same (unminified) scale the budgets were set on.
 */
/** Barrels that re-export non-JS modules (Svelte components / JSON) cannot be
 * bundled by esbuild; their tiny barrel budgets stay single-file checks and the
 * real Svelte runtime cost is covered by `svelte-published` below. */
const SINGLE_FILE_ENTRIES = new Set(['svelte', 'manifest'])

// `@floating-ui/*` is a declared runtime dependency, resolved by the consumer's
// bundler; adapters no longer copy it into dist, so the entry graph must not
// re-bundle it here either.
const ENTRY_EXTERNALS = {
  react: ['react', 'react-dom', 'react/jsx-runtime', '@iris-ui-kit/*', '@floating-ui/*'],
  vue: ['vue', '@iris-ui-kit/*', '@floating-ui/*'],
  solid: ['solid-js', 'solid-js/web', 'solid-js/store', '@iris-ui-kit/*', '@floating-ui/*'],
  svelte: ['svelte', 'svelte/*', '@iris-ui-kit/*', '@floating-ui/*'],
}

/**
 * Gzip the entry's reachable graph (no minify, peers external). Returns null
 * when esbuild is unavailable or the bundle fails — the caller fails closed
 * instead of silently falling back to the single file size.
 */
function entryGraphGzipKb(pkg, entry) {
  if (SINGLE_FILE_ENTRIES.has(pkg)) return gzipSync(readFileSync(entry)).length / KB
  if (!ESBUILD_BIN) return null
  const dir = mkdtempSync(join(tmpdir(), 'iris-size-entry-'))
  try {
    const out = join(dir, 'bundle.js')
    execFileSync(
      ESBUILD_BIN,
      [
        entry,
        '--bundle',
        '--format=esm',
        '--tree-shaking=true',
        '--platform=browser',
        '--target=es2022',
        `--outfile=${out}`,
        '--log-level=silent',
        ...(ENTRY_EXTERNALS[pkg] ?? ['@iris-ui-kit/*']).map((e) => `--external:${e}`),
      ],
      { stdio: 'ignore' },
    )
    return gzipSync(readFileSync(out)).length / KB
  } catch {
    return null
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

const baselinePath = join(repoRoot, 'scripts', 'size-baseline.json')
const baseline = existsSync(baselinePath) ? JSON.parse(readFileSync(baselinePath, 'utf8')) : {}
const current = {}
let failed = false
const rows = []

/** Format the delta vs the committed baseline (advisory — never fails). */
const deltaOf = (key, kb) => {
  const prev = baseline[key]
  if (prev === undefined) return ''
  const d = kb - prev
  if (Math.abs(d) < 0.05) return ' (Δ ~0)'
  return ` (Δ ${d > 0 ? '+' : ''}${d.toFixed(1)}KB)`
}

for (const [pkg, budgetKb] of Object.entries(BUDGETS)) {
  const entry = join(repoRoot, 'packages', pkg, 'dist', 'index.js')
  if (!existsSync(entry)) {
    rows.push({ pkg, status: 'MISSING', detail: 'dist/index.js not found — run build first' })
    failed = true
    continue
  }
  const gzipKb = entryGraphGzipKb(pkg, entry)
  if (gzipKb === null) {
    rows.push({
      pkg,
      status: 'ERROR',
      detail: 'entry graph could not be measured (esbuild unavailable or bundle failed)',
    })
    failed = true
    continue
  }
  current[pkg] = Number(gzipKb.toFixed(2))
  const over = gzipKb > budgetKb
  if (over) failed = true
  rows.push({
    pkg,
    status: over ? 'OVER' : 'ok',
    detail: `${gzipKb.toFixed(1)}KB / ${budgetKb}KB gzip (entry graph)${deltaOf(pkg, gzipKb)}`,
  })
}

const discoveredPlugins = readdirSync(join(repoRoot, 'packages')).filter(
  (name) =>
    name.startsWith('plugin-') && existsSync(join(repoRoot, 'packages', name, 'package.json')),
)
for (const pkg of discoveredPlugins) {
  if (!(pkg in PLUGIN_BUDGETS)) {
    rows.push({
      pkg,
      status: 'UNBUDGETED',
      detail: 'plugin has no published-payload budget — add one deliberately',
    })
    failed = true
  }
}

for (const [pkg, budgetKb] of Object.entries(PLUGIN_BUDGETS)) {
  const dist = join(repoRoot, 'packages', pkg, 'dist')
  const files = publishedPayloadFiles(dist)
  if (files.length === 0) {
    rows.push({
      pkg,
      status: 'MISSING',
      detail: 'published ESM payload not found — run build first',
    })
    failed = true
    continue
  }
  const gzipKb = files.reduce((total, file) => total + gzipSync(readFileSync(file)).length, 0) / KB
  current[pkg] = Number(gzipKb.toFixed(2))
  const over = gzipKb > budgetKb
  if (over) failed = true
  rows.push({
    pkg,
    status: over ? 'OVER' : 'ok',
    detail: `${gzipKb.toFixed(1)}KB / ${budgetKb}KB gzip across ${files.length} ESM/Svelte files${deltaOf(pkg, gzipKb)}`,
  })
}

for (const [name, config] of Object.entries(DIRECTORY_PAYLOAD_BUDGETS)) {
  const files = publishedPayloadFiles(config.directory)
  if (files.length === 0) {
    rows.push({
      pkg: name,
      status: 'MISSING',
      detail: 'published runtime payload not found — run build first',
    })
    failed = true
    continue
  }
  const gzipKb = files.reduce((total, file) => total + gzipSync(readFileSync(file)).length, 0) / KB
  current[name] = Number(gzipKb.toFixed(2))
  const over = gzipKb > config.budgetKb
  if (over) failed = true
  rows.push({
    pkg: name,
    status: over ? 'OVER' : 'ok',
    detail: `${gzipKb.toFixed(1)}KB / ${config.budgetKb}KB gzip across ${files.length} runtime files${deltaOf(name, gzipKb)}`,
  })
}

const publishDirectories = [
  join(repoRoot, 'packages', 'svelte', 'dist'),
  ...Object.keys(PLUGIN_BUDGETS).map((pkg) => join(repoRoot, 'packages', pkg, 'dist')),
]
const artifactViolations = publishDirectories.flatMap((dir) => forbiddenPublishedArtifacts(dir))
if (artifactViolations.length > 0) {
  rows.push({
    pkg: 'published-artifacts',
    status: 'OVER',
    detail: `${artifactViolations.length} test/harness artifact(s) found in dist; run package build/pruner`,
  })
  failed = true
}

// Per-export probes record baselines and print a Δ. Most remain advisory because
// framework adapters can legitimately share setup code; probes marked
// `enforce` are hard contracts (currently the advertised per-icon tree-shaking
// path) and fail when over budget or unmeasurable.
for (const probe of IMPORT_PROBES) {
  const result = await probe.measure()
  if (!result) {
    rows.push({
      pkg: probe.name,
      status: probe.enforce ? 'MISSING' : 'skip',
      detail: `unmeasurable — ${ESBUILD.bin === null ? `no runnable esbuild; tried ${ESBUILD.tried.join(', ')}` : 'build the package first'}`,
    })
    if (probe.enforce) failed = true
    continue
  }
  const key = `probe:${probe.name}`
  current[key] = Number(result.gzipKb.toFixed(2))
  const over = result.gzipKb > probe.budgetKb
  if (over && probe.enforce) failed = true
  rows.push({
    pkg: probe.name,
    status: over ? (probe.enforce ? 'OVER' : 'WARN') : 'ok',
    detail: `${result.gzipKb.toFixed(1)}KB / ${probe.budgetKb}KB gzip${deltaOf(key, result.gzipKb)} — ${result.note}`,
  })
}

if (UPDATE_BASELINE) {
  writeFileSync(baselinePath, JSON.stringify(current, null, 2) + '\n')
  console.log(
    `\nWrote size baseline → scripts/size-baseline.json (${Object.keys(current).length} entries)\n`,
  )
}

const pad = (s, n) => String(s).padEnd(n)
const MARK = { ok: '✓', OVER: '✗', MISSING: '✗', UNBUDGETED: '✗', WARN: '!', skip: '·' }
const printRow = (r) => {
  const mark = MARK[r.status] ?? '?'
  // Package rows get the @iris-ui-kit/ prefix + aligned columns; probe rows (whose
  // name carries spaces) print as a free-form line.
  const label = r.pkg.includes(' ') ? r.pkg : '@iris-ui-kit/' + r.pkg
  console.log(`${mark} ${pad(label, 20)} ${pad(r.status, 8)} ${r.detail}`)
}
// Probe rows carry a space in their name; everything else is a whole-package row.
const pkgRows = rows.filter((r) => !r.pkg.includes(' '))
const probeRows = rows.filter((r) => r.pkg.includes(' '))
console.log('\nBundle size budget — whole package (gzip)\n' + '─'.repeat(48))
pkgRows.forEach(printRow)
console.log('─'.repeat(48))
console.log('\nPer-export tree-shake cost (gzip, enforced where marked)\n' + '─'.repeat(48))
probeRows.forEach(printRow)
console.log('─'.repeat(48))

if (failed) {
  console.error('\n✗ size budget exceeded — trim the change or raise the budget deliberately.\n')
  process.exit(1)
}
console.log('\n✓ all packages within budget\n')
