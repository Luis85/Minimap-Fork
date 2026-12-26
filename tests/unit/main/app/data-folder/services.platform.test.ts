/**
 * Ein Dienst, den sich Aufrufer teilen, und Minimaps Datenordner (agenten-zugriff/54, 65): Fenster und Agenten fragen
 * nacheinander denselben Auflöser über dem echten Board, in beiden Reihenfolgen. Keiner bekommt die Sicht des anderen.
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { createSerially } from '@src/shared/util/serially'
import { composeEnvironmentServices } from '@src/main/app/environment-service-parts'
import type { ServiceCaller } from '@src/main/ports/environment-services'
import { entryPath } from '@src/shared/brands'
import { boardParts, mapParts, noWorkflowRuns } from '@tests/fakes/agent-board'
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

/** Der echte Auflöser über dem echten Board dieser Welt. */
const resolver = () =>
  composeEnvironmentServices(
    {
      board: boardParts(world.files),
      projectMap: mapParts(boardParts(world.files)),
      reviewReading: { ...boardParts(world.files), reviewSources: () => undefined },
      requirementsImport: importParts(world.files),
      assistant: () => undefined,
      projectWrites: createSerially(),
      workflowRuns: noWorkflowRuns
    },
    {
      openEnvironments: () => [world.environment],
      extensionOn: () => true,
      pathPlatform: 'posix',
      log: { error: () => {} }
    }
  )
const callerOf = (one: (typeof kinds)[number] | 'owner'): ServiceCaller =>
  one === 'plugin' ? { kind: one, id: 'uhr' } : { kind: one }

it.each(orders)('owner und $kind nacheinander, zuerst $first', async ({ kind, first }) => {
  const { environment } = world
  const services = resolver()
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

it.each(orders)('Bilder: owner und $kind nacheinander, zuerst $first (workflow-board/74)', async ({ kind, first }) => {
  const { environment, data } = world
  const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4])
  await writeFile(join(data, 'tickets', `${SECRET_NAME}.png`), png)
  await linkTo(join(data, 'tickets'), join(environment, '.scratch/offen/issues/assets'))
  const services = resolver()
  const read = (one: typeof kind | 'owner', src: string) =>
    services.use('images', { caller: callerOf(one), environment }, (images) => images.read(OPEN, src))
  const second = first === 'owner' ? kind : ('owner' as const)
  for (const one of [first, second, first] as const) {
    const there = await read(one, `assets/${SECRET_NAME}.png`)
    if (one === 'owner') expect(there).toMatchObject({ kind: 'image', data: png })
    else {
      // Derselbe Grund, ob es dort etwas gibt oder nicht, auf beiden Wegen dorthin.
      expect(there).toEqual({ kind: 'refused' })
      expect(await read(one, 'assets/fehlt.png')).toEqual({ kind: 'refused' })
      const direct = `../../../${relative(environment, data).split(sep).join('/')}/tickets`
      expect(await read(one, `${direct}/${SECRET_NAME}.png`)).toEqual({ kind: 'refused' })
      expect(await read(one, `${direct}/fehlt.png`)).toEqual({ kind: 'refused' })
    }
  }
})

it.each(orders)(
  'Schnelle Abnahme: owner und $kind nacheinander, zuerst $first (workflow-board/75)',
  async ({ kind, first }) => {
    const { environment, files } = world
    const verify = (title: string) => `---\nstage: verify\n---\n${ticket(title)}`
    await writeFile(join(environment, OPEN), verify('01: A'))
    await writeFile(join(world.data, 'tickets', `02-${SECRET_NAME}.md`), verify(`02: ${SECRET_TEXT}`))
    const services = resolver()
    const named = (one: typeof kind | 'owner') => {
      const caller: object = { ...callerOf(one), agentId: 'a', client: 'a' }
      return caller as ServiceCaller
    }
    const quick = (one: typeof kind | 'owner') => ({
      accept: async (path: string) => {
        const read = await files.readText(environment, entryPath(path))
        if ('reason' in read) throw new Error(read.reason)
        return services.use('quickAcceptance', { caller: named(one), environment }, (service) =>
          service.accept(entryPath(path), read.version, async () => true)
        )
      },
      undo: (token: string) =>
        services.use('quickAcceptance', { caller: named(one), environment }, (service) => service.undo(token))
    })
    const second = first === 'owner' ? kind : ('owner' as const)
    for (const one of [first, second, first] as const) {
      const stranger = one === 'owner' ? kind : ('owner' as const)
      const open = await quick(one).accept(OPEN)
      if ('reason' in open) throw new Error(open.reason)
      // Wer das Token kennt, darf zurücknehmen, gleich wer abnahm (workflow-board/82).
      expect(await quick(stranger).undo(open.token)).toMatchObject({ ticket: { path: OPEN } })
      const hidden = await quick(one).accept(HIDDEN)
      if (one !== 'owner') {
        expect(hidden).toEqual({ reason: 'confirm' })
        continue
      }
      if ('reason' in hidden) throw new Error(hidden.reason)
      // Wer das Token des Besitzers kennt, erfährt nichts über das Ticket im Datenordner.
      expect(await quick(stranger).undo(hidden.token)).toEqual({ reason: 'expired' })
      expect(await quick(one).undo(hidden.token)).toMatchObject({ ticket: { path: HIDDEN } })
    }
  }
)
