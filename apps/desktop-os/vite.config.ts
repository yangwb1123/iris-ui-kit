import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

const src = (p: string) => fileURLToPath(new URL(`../../packages/${p}`, import.meta.url))

// `serve` (dev) aliases @iris-ui-kit/* to TS source for instant HMR; `build`/`preview`
// bundle the published dist. The `@iris-ui-kit/core/window` subpath needs its own
// alias because the bare-specifier alias maps to a file, not a directory.
export default defineConfig(({ command }) => ({
  plugins: [react()],
  server: { port: 5180, strictPort: true },
  resolve:
    command === 'serve'
      ? {
          alias: {
            '@iris-ui-kit/core/window': src('core/src/window.ts'),
            '@iris-ui-kit/core/profile': src('core/src/profile.ts'),
            '@iris-ui-kit/core/commands': src('core/src/commands.ts'),
            '@iris-ui-kit/core/notifications': src('core/src/notifications.ts'),
            '@iris-ui-kit/core/owned-notifications': src('core/src/owned-notifications.ts'),
            '@iris-ui-kit/core/clipboard-history': src('core/src/clipboard-history.ts'),
            '@iris-ui-kit/core/fs': src('core/src/fs.ts'),
            '@iris-ui-kit/core/undo': src('core/src/undo.ts'),
            '@iris-ui-kit/core/grid': src('core/src/grid-surface.ts'),
            '@iris-ui-kit/core/table': src('core/src/table.ts'),
            '@iris-ui-kit/core/form': src('core/src/form-surface.ts'),
            '@iris-ui-kit/core/data': src('core/src/data-surface.ts'),
            '@iris-ui-kit/core/admin': src('core/src/admin-surface.ts'),
            '@iris-ui-kit/core/viz': src('core/src/viz-surface.ts'),
            '@iris-ui-kit/core/io': src('core/src/io-surface.ts'),
            '@iris-ui-kit/core/advanced': src('core/src/advanced-surface.ts'),
            '@iris-ui-kit/core': src('core/src/index.ts'),
            '@iris-ui-kit/tokens': src('tokens/src/index.ts'),
            '@iris-ui-kit/theme': src('theme/src/index.ts'),
            '@iris-ui-kit/skins': src('skins/src/index.ts'),
            '@iris-ui-kit/icons/registry': src('icons/src/registry.ts'),
            '@iris-ui-kit/icons/provider': src('icons/src/iconify-provider.ts'),
            '@iris-ui-kit/icons/picker': src('icons/src/icon-picker.ts'),
            '@iris-ui-kit/icons/render': src('icons/src/render.ts'),
            '@iris-ui-kit/icons/theme': src('icons/src/theme.ts'),
            '@iris-ui-kit/icons/default-set': src('icons/src/default-icons.ts'),
            '@iris-ui-kit/icons': src('icons/src/index.ts'),
            '@iris-ui-kit/react/table': src('react/src/primitives/table/index.ts'),
            '@iris-ui-kit/react': src('react/src/index.ts'),
          },
        }
      : {},
  test: {
    environment: 'jsdom',
    globals: true,
  },
}))
