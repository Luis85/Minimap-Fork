/**
 * Ein Strom im Katalog der Agenten-API (agenten-zugriff/38) antwortet nicht einmal: Das Verhalten eines Minimap-Agenten
 * kann ihn nicht lesen. Noch trägt der echte Katalog keinen, darum steht hier ein Beispiel.
 */
import { expect, it, vi } from 'vitest'
import { readBehavior } from '@src/shared/agents/model'

vi.mock('@src/shared/agent-api/catalog', async () => {
  const { echo, follow } = await import('@tests/support/agent-api-example')
  // Beide ohne Pflichtfeld: Nur die Art unterscheidet sie.
  return { AGENT_OPERATIONS: [{ ...echo, input: follow.input }, follow] }
})

it('ein Minimap-Agent kann ihn nicht mit `read` lesen', () => {
  const read = (operation: string) => ({ type: 'read', id: 'lesen', operation })
  expect(readBehavior(read('demo.echo'))).toEqual(read('demo.echo'))
  expect(readBehavior(read('demo.follow'))).toEqual({ reason: 'behavior-invalid' })
})
