/**
 * Wer Läufe und Automatik eines Checks sieht (checks/26), mit echten Ordnern und Verweisen: Seine Fassung heißt wie eine
 * Datei, ist aber keine. Führt der Ordner der Workflows oder eine Datei dieses Namens in den Datenordner, bleibt es zu.
 */
import { mkdir, rm } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { afterEach, expect, it } from 'vitest'
import { viewsSeenBy } from '@src/main/workflow/runs/library-seen'
import { contributedFile } from '@src/shared/workflows/contributed'
import type { TriggersView } from '@src/shared/workflows/runs-view'
import { dataFolderWorld, linkTo, SECRET_NAME, type DataFolderWorld } from '@tests/files/data-folder-world'

const LIMIT = { timeout: 60_000 }
const CHECK = { id: 'checks:lint', version: 'a1' }
/** Ein Name, den es unter Windows als Datei geben kann. */
const FILED = { id: 'lint', version: 'a1' }
let world: DataFolderWorld | undefined
afterEach(async () => {
  await world?.dispose()
  world = undefined
})

type Prepare = (library: string, secret: string) => Promise<unknown>

async function seen(version: typeof CHECK, prepare: Prepare): Promise<number> {
  world = await dataFolderWorld('above', { [`${SECRET_NAME}/a.bpmn`]: 'x' })
  const { environment, files, data } = world
  const library = join(environment, '.minimap', 'workflows')
  await mkdir(dirname(library), { recursive: true })
  await prepare(library, join(data, SECRET_NAME))
  const entries = [{ ...version, file: contributedFile(version) }] as TriggersView['entries']
  return (await viewsSeenBy(files, { kind: 'device' }, environment).triggers({ actor: null, entries })).entries.length
}

it.each<[string, Prepare]>([
  ['der Ordner fehlt', async () => {}],
  ['der Ordner ist leer', (library) => mkdir(library)]
])('zu sehen: %s', LIMIT, async (_, prepare) => {
  expect(await seen(CHECK, prepare)).toBe(1)
})

it.each<[string, typeof CHECK, Prepare]>([
  ['der Ordner führt in den Datenordner', CHECK, (library, secret) => linkTo(secret, library)],
  [
    'der Ordner führte dorthin, sein Ziel ist weg',
    CHECK,
    async (library, secret) => {
      await linkTo(secret, library)
      await rm(secret, { recursive: true })
    }
  ],
  [
    'eine Datei dieses Namens führt dorthin',
    FILED,
    async (library, secret) => {
      await mkdir(library)
      await linkTo(join(secret, 'a.bpmn'), join(library, contributedFile(FILED)))
    }
  ]
])('bleibt zu: %s', LIMIT, async (_, version, prepare) => {
  expect(await seen(version, prepare)).toBe(0)
})
