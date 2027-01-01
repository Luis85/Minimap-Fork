/** Eine Entscheidung verfällt mit dem Fenster und mit dem Wechsel der Zuständigkeit. */
import { expect, it, vi } from 'vitest'
import { sessionDecision } from '@src/main/ipc/routes/session-decision'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { fakePage } from '@tests/fakes/connection'

it('prüft vor jeder Rückfrage die zuständige Verbindung erneut', async () => {
  const page = fakePage(7)
  const scopes = createConnectionScopes(vi.fn())
  const current = vi.fn(() => true)
  const decision = sessionDecision(page, scopes.scopeOf, current, async () => true)!
  expect(decision.current()).toBe(true)
  expect(await decision.confirm('stop')).toBe(true)
  current.mockReturnValueOnce(false)
  expect(decision.current()).toBe(false)
  page.close()
  expect(decision.current()).toBe(false)
})
