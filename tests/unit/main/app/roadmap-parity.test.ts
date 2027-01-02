/** `roadmap.read` über Fenster und CLI (remote-control/570): dieselbe Antwort, und unter „Sehen“ ein Grund statt eines Werts. */
import { expect, it } from 'vitest'
import { createAgentApiGate } from '@src/main/agent-api'
import { roadmapHandlers } from '@src/main/agent-api/roadmap/handlers'
import { roadmapRead } from '@src/shared/agent-api/operations/read-the-roadmap'
import type { GrantLevel } from '@src/shared/agent-api/access'
import { boardParts, boardServicesOver, servicesOf } from '@tests/fakes/agent-board'
import { memoryFiles } from '@tests/fakes/memory-files'
import { facesOf } from '@tests/support/board-faces'
import { ROADMAP_PROJECT } from '@tests/support/roadmap-project'

const faces = (level?: GrantLevel, given: Record<string, string> = ROADMAP_PROJECT) => {
  const files = memoryFiles(given)
  const handlers = roadmapHandlers({ services: servicesOf(boardServicesOver(boardParts(files))), files })
  return facesOf((access) => createAgentApiGate({ operations: [roadmapRead], handlers, access }), level)
}

it('Fenster und CLI bekommen dieselbe Antwort', async () => {
  const { window, cli } = await faces('see')
  const shown = await window('roadmap.read', {})
  expect(shown).toMatchObject({ sections: [{ undertakings: [{ title: 'Erstes Release' }] }, {}, {}, {}] })
  expect(await cli('roadmap.read', {})).toEqual(shown)
})

it('unter „Sehen“ kommt ein Grund, kein Wert; das Fenster braucht keine Stufe', async () => {
  for (const level of [undefined, 'view'] as const) {
    const { window, cli } = await faces(level)
    expect(await cli('roadmap.read', {})).toEqual({ reason: 'access-pending' })
    expect(await window('roadmap.read', {})).toHaveProperty('sections')
  }
})

it('ohne Roadmap nennen beide denselben Grund', async () => {
  const { window, cli } = await faces('see', { 'README.md': 'a' })
  expect(await window('roadmap.read', {})).toMatchObject({ reason: 'roadmap-missing' })
  expect(await cli('roadmap.read', {})).toEqual({ reason: 'roadmap-missing' })
})
