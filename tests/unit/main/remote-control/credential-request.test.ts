/** Eine wartende Änderung an einer Datei mit Zugangsdaten auf dem Handy (agenten-zugriff/73): Name ja, Inhalt nein. */
import { expect, it, vi } from 'vitest'
import { nativeAccess } from '@src/main/device-sessions/native-chat'
import { catalogueTexts } from '@src/shared/prompts/text-of'

const change = { operation: 'write' as const, preview: '+ TOKEN=GEHEIM' }
const request = (requestId: string, subject: string) => ({ requestId, actionId: 'a', kind: 'file' as const, subject, change }) // prettier-ignore

it('nennt die Datei ohne ihre Änderung und lässt sie nicht blind freigeben; andere bleiben, wie sie waren', async () => {
  const item = {
    snapshot: {
      ...{ phase: 'active', sessionId: 's', runId: 'r', sequence: 3, providerId: 'codex' },
      config: { model: 'm', effort: null, profile: 'approval' },
      pending: [request('1', '.env'), request('2', 'src/a.ts')]
    },
    entry: { environment: '/projekt', conversation: { history: [] } }
  }
  const asked = vi.fn(async (subject: string) => subject === '.env')
  const chat = nativeAccess(
    { providerFor: () => undefined } as never,
    item as never,
    () => true,
    catalogueTexts('de'),
    asked
  )
  const view = await chat.read()
  expect(view?.requests).toEqual([
    { ...request('1', '.env'), change: undefined, runId: 'r', canApprove: false },
    { ...request('2', 'src/a.ts'), runId: 'r', canApprove: true }
  ])
  expect(JSON.stringify(view?.requests?.[0])).not.toContain('GEHEIM')
})
