/** Übersetzt ein TypeScript-Modul samt seinem Baum in eine Datei, damit ein Test es in einem eigenen Prozess hart beenden kann. */
import { fileURLToPath } from 'node:url'
import { rolldown } from 'rolldown'

export async function bundleWorker(input: URL, file: string): Promise<void> {
  const bundle = await rolldown({
    input: fileURLToPath(input),
    platform: 'node',
    preserveEntrySignatures: 'strict',
    resolve: {
      alias: {
        '@src': fileURLToPath(new URL('../../src', import.meta.url)),
        '@tests': fileURLToPath(new URL('..', import.meta.url))
      }
    },
    plugins: [
      {
        name: 'worker-pfad',
        load(id) {
          if (id.endsWith('?modulePath')) return 'export default ' + JSON.stringify(id.slice(0, -'?modulePath'.length))
          return null
        }
      }
    ]
  })
  try {
    await bundle.write({ file, format: 'esm', codeSplitting: false })
  } finally {
    await bundle.close()
  }
}
