// Ticket 23 (Q41, Q48): Bereinigungsvorschau und Speichern ohne Agentenverbindung, nur für Fragen der Umgebung des
// Fensters. Gespeichert wird genau der gezeigte Stand; eine neuere Fassung ist conflict. Ein zweites Speichern
// desselben Namens wird eine neue Fassung, keine stille Ersetzung.
import { describe, expect, it, vi } from 'vitest'
import { createTemplateLibrary } from '@src/main/interaction-mcp'
import { routeInteractionLibrary } from '@src/main/ipc/routes/interaction-library'
import type { WindowConnection } from '@src/main/ports/connection'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import { absolutePath } from '@src/shared/brands'
import { interactionLibrary } from '@src/shared/contract/interaction-library'
import type { Interaction } from '@src/shared/interactions/interaction'
import { memoryAppData } from '@tests/fakes/app-data'
import { fakePage } from '@tests/fakes/connection'
import { memoryFiles } from '@tests/fakes/memory-files'
import { routeHarness } from '@tests/support/route-harness'
import { opened, owner } from '../../../shared/interactions/interactions.testutil'

const here = fakePage(1)
const elsewhere = fakePage(2)

function setup(repository: Record<string, string> = {}) {
  const { appData } = memoryAppData()
  const disk = memoryFiles(repository)
  const files = {
    list: disk.list.bind(disk),
    readText: disk.readText.bind(disk)
  } as Pick<EnvironmentFiles, 'list' | 'readText' | 'makeFolder' | 'createExclusive' | 'remove'>
  const library = createTemplateLibrary({ appData, files, sameEnvironment: (a, b) => a === b })
  const mine = { ...opened(undefined, 'i1'), owner: { ...owner, environmentId: '/projekt' } }
  const foreign = { ...opened(undefined, 'i2'), owner: { ...owner, environmentId: '/anders' } }
  const book: Record<string, Interaction> = { i1: mine, i2: foreign }
  const paths: Record<string, string> = { [here.id]: '/projekt', [elsewhere.id]: '/anders' }
  const changed = vi.fn()
  const route = routeHarness<WindowConnection>((router) =>
    routeInteractionLibrary(router, {
      library,
      registry: {
        environmentOf: (sender: Pick<WindowConnection, 'id'>) => {
          const path = paths[sender.id]
          return path ? { path: absolutePath(path), id: String(sender.id) } : undefined
        }
      } as never,
      interactionOf: (id) => book[id],
      platform: { id: 'linux' },
      changed
    })
  )
  return { route, book, changed }
}

describe('Routen der eigenen Vorlagen (Ticket 23)', () => {
  it('zeigt die Vorschau und speichert genau diesen Stand, ein zweites Mal als neue Fassung', async () => {
    const { route, changed } = setup()
    const preview = await route.call(interactionLibrary.preview, { interactionId: 'i1' }, here)
    expect(preview).toMatchObject({ version: 1, kept: expect.arrayContaining([{ part: 'type', type: 'choice' }]) })
    const save = { interactionId: 'i1', version: 1, origin: 'project', name: 'Pilot' } as const
    expect(await route.call(interactionLibrary.save, save, here)).toEqual({ id: 'project.pilot', version: 1 })
    expect(await route.call(interactionLibrary.save, save, here)).toEqual({ id: 'project.pilot', version: 2 })
    expect(changed).toHaveBeenCalledTimes(2)
    expect(await route.call(interactionLibrary.list, undefined, here)).toEqual({
      templates: [
        { id: 'project.pilot', version: 2, origin: 'project', goal: 'decision', title: 'Pilot', contentType: 'choice' }
      ],
      rejected: []
    })
    expect((await route.call(interactionLibrary.list, undefined, elsewhere)).templates).toEqual([])
    expect(await route.call(interactionLibrary.remove, { id: 'project.pilot' }, here)).toEqual({ id: 'project.pilot' })
    expect((await route.call(interactionLibrary.list, undefined, here)).templates).toEqual([])
  })

  // Ohne Agent: Das Fenster liest die Teamvorlagen selbst; eine manipulierte Datei steht nur mit Grund da.
  it('listet eine manipulierte Teamdatei im Fenster als abgewiesen, ohne Session', async () => {
    const { route } = setup({ '.minimap/templates/boese.json': JSON.stringify({ id: 'team.boese', version: 1 }) })
    expect(await route.call(interactionLibrary.list, undefined, here)).toEqual({
      templates: [],
      rejected: [{ file: 'boese.json', reason: 'invalid_input', path: '/origin' }]
    })
  })

  it('eine neuere Fassung als die gezeigte ist conflict', async () => {
    const { route, book, changed } = setup()
    book['i1'] = { ...book['i1']!, version: 2 }
    const save = { interactionId: 'i1', version: 1, origin: 'personal', name: 'Pilot' } as const
    expect(await route.call(interactionLibrary.save, save, here)).toEqual({ reason: 'conflict', path: '/version' })
    expect(changed).not.toHaveBeenCalled()
  })

  it('eine Frage einer anderen Umgebung ist unauthorized', async () => {
    const { route } = setup()
    expect(await route.call(interactionLibrary.preview, { interactionId: 'i2' }, here)).toEqual({
      reason: 'unauthorized'
    })
    const save = { interactionId: 'i2', version: 1, origin: 'personal', name: 'X' } as const
    expect(await route.call(interactionLibrary.save, save, here)).toEqual({ reason: 'unauthorized' })
  })
})
