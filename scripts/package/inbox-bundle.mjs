// Eigenständiges stdio-Programm. Der Build bündelt alle JavaScript-Abhängigkeiten.
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { rolldown } from 'rolldown'

const output = resolve(process.argv[2] ?? 'artifacts/inbox/minimap-inbox.cjs')
mkdirSync(dirname(output), { recursive: true })
const bundle = await rolldown({
  input: 'scripts/package/inbox-entry.mjs',
  platform: 'node',
  plugins: [
    {
      name: 'ohne-electron-worker',
      resolveId(source) {
        return source.endsWith('?modulePath') ? '\0kein-worker' : null
      },
      load(id) {
        return id === '\0kein-worker' ? 'export default undefined' : null
      }
    }
  ]
})
try {
  await bundle.write({ file: output, format: 'cjs', codeSplitting: false })
} finally {
  await bundle.close()
}
