import { defineConfig } from 'vitest/config'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { svelteTesting } from '@testing-library/svelte/vite'

// Svelte under vitest: the svelte plugin compiles .svelte; svelteTesting adds
// auto-cleanup + the `browser` resolve condition so the client build loads.
export default defineConfig({
  plugins: [svelte(), svelteTesting()],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.ts'],
    globals: false,
    // The SSR / hydration-safety test must run under the dedicated SSR config
    // (`vitest.ssr.config.ts`: node env, server-compiled `.svelte`). Under this
    // default (browser-condition, DOM-compiled) config `svelte/server`'s
    // `render()` cannot consume the client build, so exclude it here.
    exclude: [
      'src/hydration.test.ts',
      'src/primitives/table/scroll-to-top.ssr.test.ts',
      'src/primitives/table/persist-state-ssr.test.ts',
      'src/primitives/table/formula-tables.ssr.test.ts',
      'src/primitives/icon/IrisIcon.ssr.test.ts',
      'src/provider/ControlLayout.ssr.test.ts',
      'src/provider/ComponentSize.hydration.test.ts',
      'src/primitives/table/undo.ssr.test.ts',
      'src/primitives/table/grid-columns.ssr.test.ts',
      'src/primitives/table/batch-fade-svelte.ssr.test.ts',
      'src/primitives/table/batch-fade-svelte.hydration.test.ts',
      '**/node_modules/**',
      '**/dist/**',
    ],
    setupFiles: ['./vitest-setup.ts'],
  },
})
