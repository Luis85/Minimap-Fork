/**
 * Ein Strom im Katalog (agenten-zugriff/38) ist kein Werkzeug eines eigenen Laufs. Noch trägt der echte Katalog keinen,
 * darum steht hier ein Beispiel.
 */
import { expect, it, vi } from 'vitest'
import { isOperationTool } from '@src/shared/agent-api/session-tools'

vi.mock('@src/shared/agent-api/catalog', async () => {
  const { echo, follow } = await import('@tests/support/agent-api-example')
  return { AGENT_OPERATIONS: [echo, follow] }
})

it('ein eigener Lauf bekommt ihn nicht als Werkzeug', () => {
  expect(isOperationTool('demo_echo')).toBe(true)
  expect(isOperationTool('demo_follow')).toBe(false)
})
