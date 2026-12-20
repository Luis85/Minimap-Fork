// `answer: 'frame'` setzt nur die App (agent-driven-interactions/20): Vom Agenten über das Gateway ist es in
// create_interaction und update_interaction `unsupported`, und nichts ändert sich.
import { describe, expect, it } from 'vitest'
import { canonicalJson } from '@src/shared/interactions/canonical-json'
import { exchangeSetup } from '../interaction-frame/studio-exchange.testutil'

const question = {
  id: 'stand',
  options: [
    { id: 'adopt', label: 'Übernehmen' },
    { id: 'discard', label: 'Verwerfen' }
  ]
}
const content = { type: 'custom', package: 'fragen', question, answer: 'frame' }

describe('Felder nur für die App', () => {
  it('weist answer vom Agenten bei Anlage und neuer Fassung ab', async () => {
    const { core, peer, sourceId } = await exchangeSetup()
    const before = canonicalJson(core.controller.book().interactions)
    const created = await peer.receive({
      id: 3,
      op: 'call',
      tool: 'create_interaction',
      input: { requestKey: 'k2', content }
    })
    expect(created).toEqual({ id: 3, reason: 'unsupported', path: '/content/answer' })
    const revised = await peer.receive({
      id: 4,
      op: 'call',
      tool: 'update_interaction',
      input: { requestKey: 'k3', interactionId: sourceId, baseVersion: 1, content }
    })
    expect(revised).toEqual({ id: 4, reason: 'unsupported', path: '/content/answer' })
    expect(canonicalJson(core.controller.book().interactions)).toBe(before)
  })
})
