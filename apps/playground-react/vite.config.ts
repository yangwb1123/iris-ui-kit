import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * Resolve a workspace package to its TypeScript source entry.
 * Used in dev so the playground runs the libraries straight from source —
 * no build step, and edits to any `@iris-ui-kit/*` package hot-reload instantly.
 */
const src = (name: string) =>
  fileURLToPath(new URL(`../../packages/${name}/src/index.ts`, import.meta.url))

/** Resolve a workspace package's subpath entry (e.g. `core/undo`) to its source file. */
const srcSubpath = (name: string, subpath: string) =>
  fileURLToPath(new URL(`../../packages/${name}/src/${subpath}.ts`, import.meta.url))

/**
 * Alias every group subpath of a package (`@iris-ui-kit/react/form`, …) to its
 * source entry. The bare alias below is a string PREFIX match, so without these
 * entries first a deep import like `@iris-ui-kit/react/provider` (used inside
 * published plugin dist files) would resolve to `src/index.ts/provider` and
 * fail to load. Mirrors the package's own `tsup` entry enumeration so it never
 * drifts.
 */
function subpathAliases(pkg: string, bare: string): Record<string, string> {
  const aliases: Record<string, string> = {}
  const srcDir = fileURLToPath(new URL(`../../packages/${pkg}/src`, import.meta.url))
  for (const dir of readdirSync(srcDir, { withFileTypes: true })) {
    const entry = ['index.ts', 'index.tsx'].find((file) => existsSync(join(srcDir, dir.name, file)))
    if (dir.isDirectory() && entry) {
      // Group dirs are directories (`src/provider/index.ts`), not bare files.
      aliases[`${bare}/${dir.name}`] = fileURLToPath(
        new URL(`../../packages/${pkg}/src/${dir.name}/${entry}`, import.meta.url),
      )
    }
  }
  // Primitive surfaces promoted to their own sub-path (`/cascader`, `/table`, …)
  // live under src/primitives/<name>/index.ts, not src/<name>/index.ts.
  const primitivesDir = join(srcDir, 'primitives')
  if (existsSync(primitivesDir)) {
    for (const dir of readdirSync(primitivesDir, { withFileTypes: true })) {
      const entry = ['index.ts', 'index.tsx'].find((file) =>
        existsSync(join(primitivesDir, dir.name, file)),
      )
      if (dir.isDirectory() && entry) {
        aliases[`${bare}/${dir.name}`] = fileURLToPath(
          new URL(`../../packages/${pkg}/src/primitives/${dir.name}/${entry}`, import.meta.url),
        )
      }
    }
  }
  return aliases
}

/**
 * Plugin package exports point at generated `dist` files, which are intentionally
 * ignored and may not exist in a fresh checkout. Keep the playground's dev
 * promise (no package build required) by resolving every TS plugin subpath to
 * its source entry as well.
 */
const pluginAliases = Object.fromEntries(
  readdirSync(fileURLToPath(new URL('../../packages', import.meta.url)), {
    withFileTypes: true,
  })
    .filter((dir) => dir.isDirectory() && dir.name.startsWith('plugin-'))
    .flatMap((dir) => Object.entries(subpathAliases(dir.name, `@iris-ui-kit/${dir.name}`))),
)

// In `serve` (dev) we alias to source; in `build` (and the `preview` that
// serves it) we leave the aliases off so the app bundles the real published
// `dist` artifacts.
export default defineConfig(({ command }) => ({
  plugins: [react()],
  server: {
    port: 5174,
    strictPort: true,
  },
  resolve:
    command === 'serve'
      ? {
          alias: {
            // Subpath aliases must precede the bare `@iris-ui-kit/core` alias below —
            // the bare alias maps to a single file (`src/index.ts`), so without a
            // more specific entry first, a deep import like `@iris-ui-kit/core/undo`
            // (used internally by `@iris-ui-kit/react`'s undo module) would resolve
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
            ...pluginAliases,
            ...subpathAliases('react', '@iris-ui-kit/react'),
            '@iris-ui-kit/react': src('react'),
          },
        }
      : {},
}))
