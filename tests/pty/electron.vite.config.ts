import { resolve } from 'node:path'
import { defineConfig } from 'electron-vite'

export default defineConfig({
  main: {
    build: {
      rollupOptions: {
        input: { index: resolve(import.meta.dirname, 'windows-main.ts') },
        external: ['vitest', 'node-pty']
      }
    }
  }
})
