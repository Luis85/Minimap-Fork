/**
 * Ein Dienst, den sich Aufrufer teilen, und Minimaps Datenordner (agenten-zugriff/54, 65): Fenster und Agenten fragen
 * nacheinander denselben Auflöser über dem echten Board, in beiden Reihenfolgen. Keiner bekommt die Sicht des anderen.
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { composeEnvironmentServices } from '@src/main/app/environment-service-parts'
import type { ServiceCaller } from '@src/main/ports/environment-services'
import { boardParts } from '@tests/fakes/agent-board'
import { importParts } from '@tests/fakes/requirements-import'
import {
  DATA_NAME,
  dataFolderWorld,
  linkTo,
  SECRET_NAME,
  SECRET_TEXT,
  type DataFolderWorld
} from '@tests/files/data-folder-world'

const ticket = (title: string) => `# ${title}\n\n**Type:** task\n\n**Status:** ready-for-agent\n`
const OPEN = '.scratch/offen/issues/01-a.md'
const HIDDEN = `.scratch/offen/issues/02-${SECRET_NAME}.md`

let world: DataFolderWorld
beforeEach(async () => {
  world = await dataFolderWorld('above', { [`tickets/02-${SECRET_NAME}.md`]: ticket(`02: ${SECRET_TEXT}`) })
  await mkdir(join(world.environment, '.scratch/offen/issues'), { recursive: true })
  await writeFile(join(world.environment, OPEN), ticket('01: A'))
  await linkTo(join(world.data, 'tickets', `02-${SECRET_NAME}.md`), join(world.environment, HIDDEN))
})
afterEach(() => world.dispose())

const kinds = ['external', 'minimap-agent', 'plugin'] as const
const orders = kinds.flatMap((kind) => [
  { kind, first: 'owner' as const },
  { kind, first: kind }
])

it.each(orders)('owner und $kind nacheinander, zuerst $first', async ({ kind, first }) => {
  const { environment, files } = world
  const services = composeEnvironmentServices(
    { board: boardParts(files), requirementsImport: importParts(files) },
    {
      openEnvironments: () => [environment],
      extensionOn: () => true,
      pathPlatform: 'posix',
      log: { error: () => {} }
    }
  )
  const callerOf = (one: typeof kind | 'owner'): ServiceCaller =>
    one === 'plugin' ? { kind: one, id: 'uhr' } : { kind: one }
  const read = async (one: typeof kind | 'owner') => {
    const answer = await services.use('board', { caller: callerOf(one), environment }, (board) =>
      board.read(environment)
    )
    if ('reason' in answer) throw new Error(answer.reason)
    return answer.snapshot
  }
  const second = first === 'owner' ? kind : ('owner' as const)
  // Dreimal: Auch was der Erste nach dem Zweiten liest, ist seine eigene Sicht.
  for (const one of [first, second, first] as const) {
    const snapshot = await read(one)
    const paths = snapshot.tickets.map(({ path }) => String(path))
    if (one === 'owner') expect(paths).toEqual([OPEN, HIDDEN])
    else {
      expect(paths).toEqual([OPEN])
      expect(JSON.stringify(snapshot)).not.toMatch(new RegExp(`${SECRET_NAME}|${SECRET_TEXT}|${DATA_NAME}`))
    }
  }
})
