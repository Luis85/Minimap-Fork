// Ticket 04: Die Routen des App-Rahmens zählen nur die Umgebung des Fensters und prüfen Ein- und Ausgaben am Vertrag.
import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { createInteractionFrame } from '@src/main/interaction-frame'
import { createStoredController } from '@src/main/interaction-mcp'
import { routeInteractions } from '@src/main/ipc/routes/interactions'
import type { Page } from '@src/main/ports/page'
import { absolutePath } from '@src/shared/brands'
import { interactions } from '@src/shared/contract/interactions'
import { eventIdSchema, interactionIdSchema } from '@src/shared/interactions/ids'
import { interactionRequestSchema } from '@src/shared/interactions/mcp'
import { routeHarness } from '@tests/support/route-harness'
import { fakeBrowserHost } from '@tests/fakes/browser-host'
import { fakeInteractionPackages } from '@tests/fakes/interaction-packages'
import { memoryInteractionStore } from '@tests/fakes/interaction-store'
import { sid } from '@tests/fakes/session-id'

const ENV = '/projekt'
const page = (id: number) => ({ id, isDestroyed: () => false }) as Page
const here = page(1)
const elsewhere = page(2)

async function setup(cwd = ENV) {
  const controller = createStoredController(
    {
      now: () => 0,
      newId: () => v.parse(interactionIdSchema, 'i1'),
      newEventId: () => v.parse(eventIdSchema, 'c1')
    },
    memoryInteractionStore(() => 0).store
  )
  const host = fakeBrowserHost()
  const frame = createInteractionFrame({
    controller,
    packages: fakeInteractionPackages(),
    host,
    newInstance: () => 'g1'
  })
  const caller = { environmentId: cwd, principal: 'claude', sessionId: sid('s1'), runId: 'r1' }
  const input = {
    requestKey: 'k1',
    title: 'Navigation',
    content: {
      type: 'custom',
      package: 'fragen',
      question: {
        id: 'layout',
        options: [
          { id: 'side', label: 'Seitenleiste' },
          { id: 'top', label: 'Kopfleiste' }
        ]
      }
    }
  }
  const request = v.parse(interactionRequestSchema, { tool: 'create_interaction', input })
  await controller.call(caller, request, new AbortController().signal)
  const route = routeHarness<Page>((router) =>
    routeInteractions(router, {
      frame,
      registry: {
        environmentOf: (sender: Pick<Page, 'id'>) =>
          sender.id === here.id ? { path: absolutePath(ENV), id: 'e' } : { path: absolutePath('/anders'), id: 'f' }
      } as never,
      worktrees: { rootsOf: (path) => (path === ENV ? ['/wt/feature-a'] : []) },
      pathPlatform: 'posix'
    })
  )
  return { route, frame, host }
}

describe('Routen des App-Rahmens', () => {
  it('liefert die Fragen der Umgebung des Fensters', async () => {
    const { route } = await setup()
    expect(await route.call(interactions.items, undefined, here)).toMatchObject([
      { interactionId: 'i1', title: 'Navigation', state: 'pending', question: { id: 'layout' } }
    ])
    expect(await route.call(interactions.items, undefined, elsewhere)).toEqual([])
  })

  it('öffnet, platziert und sendet nur für eine Frage der eigenen Umgebung', async () => {
    const { route, frame, host } = await setup()
    expect(await route.call(interactions.open, { interactionId: 'i1' }, elsewhere)).toEqual({ reason: 'unauthorized' })
    expect(await route.call(interactions.open, { interactionId: 'i1' }, here)).toEqual({ tabId: 'g1' })
    route.send(
      interactions.reportBounds,
      { interactionId: 'i1', generation: 1, rect: { x: 0, y: 0, width: 10, height: 10 } },
      here
    )
    expect(host.placements('g1')).toHaveLength(1)
    frame.propose('g1', { kind: 'selection', questionId: 'layout', optionIds: ['top'] })
    const action = { interactionId: 'i1', action: 'send', version: 1, eventId: 'k-1', optionId: 'top' } as const
    expect(await route.call(interactions.send, action, elsewhere)).toEqual({ reason: 'unauthorized' })
    expect(await route.call(interactions.send, action, here)).toMatchObject({
      sent: { kind: 'answer', optionId: 'top', delivery: 'stored' }
    })
    route.send(interactions.close, { interactionId: 'i1' }, here)
    await Promise.resolve()
    expect(host.tabs()).toEqual([])
  })

  it('zählt Fragen aus einem Worktree der Umgebung und aus Unterordnern dazu', async () => {
    for (const cwd of ['/wt/feature-a', '/wt/feature-a/app', '/projekt/pakete/web']) {
      const { route } = await setup(cwd)
      expect(await route.call(interactions.items, undefined, here)).toMatchObject([{ interactionId: 'i1' }])
      expect(await route.call(interactions.open, { interactionId: 'i1' }, here)).toEqual({ tabId: 'g1' })
      expect(await route.call(interactions.items, undefined, elsewhere)).toEqual([])
    }
  })
})
