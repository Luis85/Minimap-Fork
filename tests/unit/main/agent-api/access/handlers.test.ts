/**
 * `access.journal` hinter dem Tor (agenten-zugriff/45): Nur das Fenster bekommt eine Seite, der eigene Agent und der
 * fremde Client am Tor mit jeder Stufe `human-only`, und `no-access`, wenn der Handler ohne das Tor gerufen wird.
 */
import { describe, expect, it, vi } from 'vitest'
import { createAgentApiGate, createGrantJournal } from '@src/main/agent-api'
import { accessHandlers } from '@src/main/agent-api/access/handlers'
import type { GrantFact } from '@src/shared/agent-api/grant-journal'
import {
  accessGrant,
  accessPreGrant,
  clientTokensCreate,
  clientTokensRevoke
} from '@src/shared/agent-api/operations/decide-who-has-access'
import { accessJournal } from '@src/shared/agent-api/operations/see-who-has-access'
import { absolutePath } from '@src/shared/brands'
import { memoryGrantJournalFile } from '@tests/fakes/grant-journal'
import { codex, ownAgent, owner, U } from '@tests/support/agent-api-example'

const OPERATIONS = [accessJournal, accessGrant, accessPreGrant, clientTokensCreate, clientTokensRevoke] as const
const V = absolutePath('/v')
const at = { holder: 'client:codex-1', level: 'see', term: '1h', way: 'window-card' } as const

function setup() {
  const file = memoryGrantJournalFile()
  const grants = createGrantJournal({ file, now: () => 7, platform: 'posix', log: { error: vi.fn() } })
  grants.start({})
  const facts: GrantFact[] = [U, V, U].map((environment) => ({ kind: 'granted', environment, ...at }))
  for (const fact of facts) grants.give(fact)
  const access = { check: vi.fn(() => ({ ok: true, level: 'control' }) as const), peek: () => ({ ok: true }) as never }
  const handlers = accessHandlers({ grants })
  const gate = createAgentApiGate({ operations: OPERATIONS, handlers, access })
  const ask = (input: object) => gate.forWindow.answer({ operation: 'access.journal', caller: owner, input })
  return { access, ask, file, gate, handlers }
}

describe('access.journal', () => {
  it('das Fenster liest seinen Ordner, neueste zuerst, und Seite für Seite', async () => {
    const { ask } = setup()
    const entry = (seq: number) => ({ seq, at: 7, kind: 'granted', environment: U, ...at })
    const page = { began: 7, unreadable: 0, newer: false, pending: 0 }
    expect(await ask({ limit: 2 })).toEqual({ ok: true, value: { entries: [entry(4), entry(2)], more: true, ...page } })
    expect(await ask({ limit: 2, before: 2 })).toEqual({
      ok: true,
      value: { entries: [{ seq: 1, at: 7, kind: 'began' }], more: false, ...page }
    })
  })

  it('mit everyFolder jeden Ordner', async () => {
    const { ask } = setup()
    expect(await ask({ everyFolder: true })).toMatchObject({ value: { entries: [4, 3, 2, 1].map((seq) => ({ seq })) } })
  })

  it('ein Journal, das sich nicht lesen lässt, ist journal-unreadable, wie ein fehlendes', async () => {
    const { ask, file } = setup()
    file.unreadable = true
    expect(await ask({})).toEqual({ reason: 'journal-unreadable' })
    const none = accessHandlers({})['access.journal']
    expect(await none.run({ caller: owner, input: { limit: 1, everyFolder: false } } as never)).toEqual({
      reason: 'journal-unreadable'
    })
  })

  it.each([
    ['ein eigener Agent', ownAgent],
    ['ein fremder Client', codex]
  ])(
    '%s bekommt human-only, auch mit „Steuern“, ohne Anfrage, und auch am Tor vorbei nichts',
    async (_name, caller) => {
      const { access, gate, handlers } = setup()
      expect(await gate.answer({ operation: 'access.journal', caller, input: {} })).toEqual({ reason: 'human-only' })
      expect(access.check).not.toHaveBeenCalled()
      const handler = handlers['access.journal']
      const request = { caller, input: { limit: 1, everyFolder: true } } as never
      expect(await handler.scope(request)).toEqual({ reason: 'no-access' })
      expect(await handler.run(request)).toEqual({ reason: 'no-access' })
    }
  )
})
