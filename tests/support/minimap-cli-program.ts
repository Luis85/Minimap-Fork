/**
 * Die CLI `minimap` für Prozesstests: der Einstieg aus `scripts/package/`, gebündelt wie für das Paket, nur mit
 * `demo.echo` und dem Strom `demo.follow` aus `./agent-api-example.ts` im Katalog (agenten-zugriff/38).
 */
import { resolve } from 'node:path'
import { bundleProgram } from '../../scripts/lib/node-sea.mjs'

const KERNEL = 'unitedOperations(KERNEL_OPERATIONS,'

const exampleOperations = {
  name: 'beispiel-operationen',
  resolveId: (source: string) => (source.startsWith('@src/') ? resolve('src', `${source.slice(5)}.ts`) : null),
  transform(code: string, id: string) {
    if (!/[\\/]shared[\\/]agent-api[\\/]catalog\.ts$/.test(id)) return null
    const example = JSON.stringify(resolve('tests/support/agent-api-example.ts'))
    const extended = code.replace(KERNEL, 'unitedOperations([...KERNEL_OPERATIONS, echo, follow],')
    if (extended === code) throw new Error('Der Katalog entsteht nicht mehr aus KERNEL_OPERATIONS.')
    return `import { echo, follow } from ${example}\n${extended}`
  }
}

/** Bündelt das Programm nach `output`. */
export const bundleExampleCli = (output: string): Promise<void> =>
  bundleProgram('scripts/package/minimap-cli-entry.mjs', output, [exampleOperations])
