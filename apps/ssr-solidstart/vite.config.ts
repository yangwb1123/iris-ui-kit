import { solidStart } from '@solidjs/start/config'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const src = (path: string) => fileURLToPath(new URL(path, import.meta.url))

export default defineConfig({
  plugins: [solidStart({ appRoot: './src', ssr: true })],
  server: { port: 5183 },
  resolve: {
    alias: {
      '@iris-ui-kit/solid/table': src('../../packages/solid/src/primitives/table/index.ts'),
      '@iris-ui-kit/solid': src('../../packages/solid/src/index.tsx'),
    },
  },
})
