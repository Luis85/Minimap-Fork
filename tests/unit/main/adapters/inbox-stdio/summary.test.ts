import { it, expect } from 'vitest'
import { inboxSummary } from '@src/main/adapters/inbox-stdio/summary'

it('behält Nachrichtenkennungen und Cursor auch bei langen Seiten und begrenzt Markdown', () => {
  const cursor = 'a'.repeat(64)
  const item = {
    thread_id: 'thread',
    message_id: 'message',
    from: 'agent:author',
    body: 'Bitte prüfen\\n' + 'a'.repeat(65536),
    secret: 'vertraulich'
  }
  const output = inboxSummary({ items: Array.from({ length: 100 }, () => item), next_cursor: cursor })
  for (const value of ['thread', 'message', 'agent:author', 'Bitte prüfen', cursor]) expect(output).toContain(value)
  expect(output).not.toContain('vertraulich')
  expect(output.length).toBeLessThanOrEqual(4096)
})
it('liefert Belege, Zustände, Aktions- und Übernahmekennungen statt eines pauschalen OK', () => {
  const receipt = {
    thread_id: 'thread',
    message_id: 'message',
    action_id: 'action',
    claim_id: 'claim',
    deliveries: [{ recipient: 'human:owner', state: 'pending_reconciliation' }]
  }
  const summary = inboxSummary(receipt)
  for (const value of ['thread', 'message', 'action', 'claim', 'human:owner', 'pending_reconciliation'])
    expect(summary).toContain(value)
  expect(inboxSummary({ registration_required: true, version: 2 })).toContain('registration_required')
})
