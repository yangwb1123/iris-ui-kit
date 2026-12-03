import { defineConfig } from 'tsup'
import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { solidSsrSafeBuild } from '../../scripts/solid-ssr-build.ts'

/**
 * Build the full barrel (`index`) plus a flattened entry per top-level group
 * (`theme`, `skins`, `admin`, …) so consumers can deep-import an area:
 * `@iris-ui-kit/solid/admin`. Enumerated from the source tree so it never drifts.
 *
 * Solid JSX cannot be compiled by esbuild alone — `esbuild-plugin-solid` runs
 * babel-preset-solid so the output is real Solid reactivity (not React-style
 * createElement). Output is pre-compiled-for-DOM, which works in any Solid app.
 */
function buildEntries(): Record<string, string> {
  const entries: Record<string, string> = { index: 'src/index.tsx' }
  for (const dir of readdirSync('src', { withFileTypes: true })) {
    if (dir.isDirectory() && dir.name !== 'primitives') {
      const ts = join('src', dir.name, 'index.ts')
      const tsx = join('src', dir.name, 'index.tsx')
      const entry = existsSync(tsx) ? tsx : existsSync(ts) ? ts : undefined
      if (entry) entries[dir.name] = entry
    }
  }
  // Hot areas: expose a few heavy primitive surfaces alone so consumers
  // importing only those do not pull the whole barrel. Keep this list small —
  // per-primitive .d.ts for every component exhausts the dts worker.
  for (const name of [
    'table',
    'cascader',
    'color-picker',
    'month-picker',
    'transfer',
    'command-palette',
    'tree-select',
    'carousel',
    'mentions',
    'tour',
    'masonry',
    'watermark',
  ]) {
    const path = join('src', 'primitives', name, 'index.ts')
    if (existsSync(path)) entries[name] = path
  }
  return entries
}

export default defineConfig({
  entry: buildEntries(),
  format: ['esm', 'cjs'],
  dts: true,
  sourcemap: true,
  clean: true,
  treeshake: true,
  // Compact release output without renaming component/function identifiers.
  minifyWhitespace: true,
  minifySyntax: true,
  target: 'es2022',
  ...solidSsrSafeBuild(),
  external: [
    'solid-js',
    'solid-js/web',
    'solid-js/store',
    '@iris-ui-kit/core',
    '@iris-ui-kit/skins',
    '@iris-ui-kit/theme',
    '@iris-ui-kit/tokens',
    '@iris-ui-kit/icons',
    // Runtime dependency: resolved once by the consumer's bundler, not copied
    // into every adapter entry (it was ~48KB raw / ~13KB gzip per package).
    '@floating-ui/dom',
    '@floating-ui/core',
    '@floating-ui/utils',
    '@floating-ui/dom',
  ],
})
