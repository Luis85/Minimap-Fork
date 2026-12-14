import { expect, it, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { createWindowScopes } from '@src/main/page/window-scope'
import { confirmWriter, writerQuestions } from '@src/main/ipc/routes/confirm-writer'

it('bindet die Zustimmung an Fenster und Frage und widerruft sie beim Neuladen', async () => {
  const scopes = createWindowScopes(vi.fn())
  const owner = { id: 1, send: vi.fn(), isDestroyed: () => false, isLoading: () => false, isCrashed: () => false }
  const { dialog, answer } = writerQuestions(scopes.scopeOf)
  const ask = () => confirmWriter(dialog, owner)(absolutePath('/repo'), [{ kind: 'workflow', label: 'Lauf 42' }])
  const first = ask()
  expect(owner.send).toHaveBeenCalledWith(
    'sessions.writer-question',
    expect.objectContaining({ requestId: 1, detail: expect.stringContaining('Workflow · Lauf 42') })
  )
  answer(1, true, { id: 2 })
  scopes.endScopeOf(owner, 'reload')
  await expect(first).resolves.toBe(false)
  const next = ask()
  answer(1, true, owner)
  answer(2, false, owner)
  await expect(next).resolves.toBe(false)
  const last = ask()
  answer(3, true, owner)
  await expect(last).resolves.toBe(true)
  scopes.dispose()
})
