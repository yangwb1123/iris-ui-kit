import { defineConfig } from 'vite'
import solid from 'vite-plugin-solid'
import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

/** Resolve a workspace package to its TS source entry (dev runs from source). */
const src = (name: string) =>
  fileURLToPath(
    new URL(`../../packages/${name}/src/index.${name === 'solid' ? 'tsx' : 'ts'}`, import.meta.url),
  )

/** Resolve a workspace package's subpath entry (e.g. `core/undo`) to its source file. */
const srcSubpath = (name: string, subpath: string) =>
  fileURLToPath(new URL(`../../packages/${name}/src/${subpath}.ts`, import.meta.url))

/**
 * Alias every group subpath of a package (`@iris-ui-kit/solid/form`, …) to its
 * source entry. The bare alias below is a string PREFIX match, so without these
 * entries first a deep import like `@iris-ui-kit/solid/provider` (used inside
 * published plugin dist files) would resolve to `src/index.ts/provider` and
 * fail to load. Group dirs are directories (`src/provider/index.ts`), not bare
 * files — mirrors the package's own tsup entry enumeration.
 */
function subpathAliases(pkg: string, bare: string): Record<string, string> {
  const aliases: Record<string, string> = {}
  const srcDir = fileURLToPath(new URL(`../../packages/${pkg}/src`, import.meta.url))
  for (const dir of readdirSync(srcDir, { withFileTypes: true })) {
    if (dir.isDirectory() && existsSync(join(srcDir, dir.name, 'index.ts'))) {
      aliases[`${bare}/${dir.name}`] = fileURLToPath(
        new URL(`../../packages/${pkg}/src/${dir.name}/index.ts`, import.meta.url),
      )
    }
  }
  // Primitive surfaces promoted to their own sub-path (`/cascader`, `/table`, …)
  // live under src/primitives/<name>/index.ts, not src/<name>/index.ts.
  const primitivesDir = join(srcDir, 'primitives')
  if (existsSync(primitivesDir)) {
    for (const dir of readdirSync(primitivesDir, { withFileTypes: true })) {
      if (dir.isDirectory() && existsSync(join(primitivesDir, dir.name, 'index.ts'))) {
        aliases[`${bare}/${dir.name}`] = fileURLToPath(
          new URL(`../../packages/${pkg}/src/primitives/${dir.name}/index.ts`, import.meta.url),
        )
      }
    }
  }
  return aliases
}

// `serve` (dev) aliases @iris-ui-kit/* to source for instant HMR; `build`/`preview`
// bundle the real published dist artifacts.
export default defineConfig(({ command }) => ({
  plugins: [solid()],
  server: {
    port: 5177,
    strictPort: true,
  },
  test: {
    // This app does not use jest-dom. The filename tells vite-plugin-solid not
    // to auto-inject its optional peer as an unresolvable setup module.
    setupFiles: ['./vitest.setup.no-jest-dom.ts'],
    // Playwright specs have their own runner and must not be collected by
    // Vitest's default `*.spec.ts` discovery.
    exclude: ['**/node_modules/**', 'e2e/**'],
  },
  resolve:
    command === 'serve'
      ? {
          alias: {
            // Subpath aliases must precede the bare `@iris-ui-kit/core` alias below —
            // the bare alias maps to a single file (`src/index.tsx`), so without a
            // more specific entry first, a deep import like `@iris-ui-kit/core/undo`
            // (used internally by `@iris-ui-kit/solid`'s undo module) would resolve
            // against that file instead of `src/undo.ts` and fail to load.
            '@iris-ui-kit/core/undo': srcSubpath('core', 'undo'),
            '@iris-ui-kit/core/grid': srcSubpath('core', 'grid-surface'),
            '@iris-ui-kit/core/table': srcSubpath('core', 'table'),
            '@iris-ui-kit/core/form': srcSubpath('core', 'form-surface'),
            '@iris-ui-kit/core/data': srcSubpath('core', 'data-surface'),
            '@iris-ui-kit/core/admin': srcSubpath('core', 'admin-surface'),
            '@iris-ui-kit/core/viz': srcSubpath('core', 'viz-surface'),
            '@iris-ui-kit/core/io': srcSubpath('core', 'io-surface'),
            '@iris-ui-kit/core/advanced': srcSubpath('core', 'advanced-surface'),

            '@iris-ui-kit/core': src('core'),
            '@iris-ui-kit/tokens': src('tokens'),
            '@iris-ui-kit/theme': src('theme'),
            '@iris-ui-kit/skins': src('skins'),
            '@iris-ui-kit/icons/registry': srcSubpath('icons', 'registry'),
            '@iris-ui-kit/icons/provider': srcSubpath('icons', 'iconify-provider'),
            '@iris-ui-kit/icons/picker': srcSubpath('icons', 'icon-picker'),
            '@iris-ui-kit/icons/render': srcSubpath('icons', 'render'),
            '@iris-ui-kit/icons/theme': srcSubpath('icons', 'theme'),
            '@iris-ui-kit/icons/default-set': srcSubpath('icons', 'default-icons'),
            '@iris-ui-kit/icons': src('icons'),
            '@iris-ui-kit/solid/form': srcSubpath('solid', 'form/index'),
            ...subpathAliases('solid', '@iris-ui-kit/solid'),
            '@iris-ui-kit/solid': src('solid'),
          },
        }
      : {},
}))
