// Zusammenbau der Veröffentlichungsprüfung (agent-driven-interactions/12): Mit Paketen geht jede Custom-Seite erst
// durch die Prüfung, und der Start räumt Reste früherer Läufe weg.
import { describe, expect, it, vi } from 'vitest'
import { composeInteractions } from '@src/main/ipc/plugins/interactions/parts'
import { createInteractionStore } from '@src/main/adapters/app-data/interaction-store'
import { Scope } from '@src/main/lifecycle'
import type { AppFiles } from '@src/main/host'
import { memoryAppData } from '@tests/fakes/app-data'
import { fakeInteractionPackages } from '@tests/fakes/interaction-packages'
import { fakePackageDrafts } from '@tests/fakes/package-drafts'

describe('Veröffentlichungsprüfung im Zusammenbau', () => {
  it('prüft Custom-Seiten vor dem Controller und räumt beim Start auf', async () => {
    const log = { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() }
    const drafts = fakePackageDrafts()
    const sweep = vi.spyOn(drafts, 'sweep')
    const packages = { ...fakeInteractionPackages(), read: vi.fn(), ...drafts }
    const core = composeInteractions(
      {
        platform: { id: 'linux' },
        interactionStore: (data) => createInteractionStore(data),
        canonicalPath: async (path) => path,
        interactionPackages: () => packages
      },
      {
        appData: memoryAppData().appData,
        appFiles: {} as AppFiles,
        log,
        own: new Scope(log).own,
        places: () => ({ environments: [], rootsOf: () => [] })
      }
    )
    expect(sweep).toHaveBeenCalledTimes(1)
    const caller = {
      environmentId: '/projekt',
      principal: 'claude',
      sessionId: '11111111-1111-4111-8111-111111111111',
      runId: 'r1'
    } as Parameters<NonNullable<typeof core.publication>['call']>[0]
    const content = {
      type: 'custom',
      package: 'fehlt',
      question: {
        id: 'q',
        options: [
          { id: 'a', label: 'A' },
          { id: 'b', label: 'B' }
        ]
      }
    }
    const refused = await core.publication?.call(
      caller,
      { tool: 'create_interaction', input: { requestKey: 'k1', content } } as Parameters<
        NonNullable<typeof core.publication>['call']
      >[1],
      new AbortController().signal
    )
    expect(refused).toMatchObject({ reason: 'check_failed', check: { findings: [{ kind: 'missing_package' }] } })
  })
})
