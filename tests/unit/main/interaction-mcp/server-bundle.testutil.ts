/**
 * Das Skript des MCP-Prozesses `minimap-interactions` als eigene Datei, wie es
 * der Build über `?modulePath` neben den Hauptprozess legt: Einstieg
 * `src/main/adapters/interactions-mcp/server.ts`, gebündelt mit allen
 * Abhängigkeiten, ausführbar mit Node allein. Der Test bündelt mit Vite statt
 * mit electron-vite und startet das Skript mit Node statt mit dem Programm der
 * App als Node (`ELECTRON_RUN_AS_NODE`).
 *
 * Der Pfad steht fest, bevor gebündelt wird: `vi.mock` von `server?modulePath`
 * braucht ihn schon beim Laden der Testdatei.
 */
import { rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const folder = join(tmpdir(), `minimap-interactions-server-${process.pid}-${process.env['VITEST_POOL_ID'] ?? '0'}`)
const entry = fileURLToPath(new URL('../../../../src/main/adapters/interactions-mcp/server.ts', import.meta.url))

/** Wo das gebündelte Skript liegt. */
export const SERVER_SCRIPT = join(folder, 'server.mjs')

/** Bündelt das Skript nach `SERVER_SCRIPT`. */
export async function bundleServer(): Promise<void> {
  await build({
    configFile: false,
    logLevel: 'warn',
    build: {
      ssr: entry,
      outDir: folder,
      emptyOutDir: true,
      minify: false,
      rollupOptions: { output: { format: 'es', entryFileNames: 'server.mjs' } }
    },
    ssr: { noExternal: true, target: 'node' }
  })
}

export function removeServer(): void {
  rmSync(folder, { recursive: true, force: true })
}
