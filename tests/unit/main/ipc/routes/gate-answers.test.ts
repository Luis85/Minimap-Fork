/** Ein Grund, den der Eintrag nicht kennt: ein Fehler, außer das Fenster ist schon fort (git/14). */
import { describe, expect, it } from 'vitest'
import type { AgentOperationParts } from '@src/main/ipc/routes/agent-operations'
import { askOperation } from '@src/main/ipc/routes/gate-answers'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { boardShow } from '@src/shared/agent-api/operations/work-with-the-board'
import { failureOf } from '@src/shared/failure'
import { fakePage } from '@tests/fakes/connection'

function world(reason: string = 'extension-off') {
  const scopes = createConnectionScopes(() => {})
  const page = fakePage(7)
  let off!: () => void
  const answered = new Promise<{ reason: string }>((resolve) => (off = () => resolve({ reason })))
  const parts = {
    gate: { answer: () => answered },
    registry: { environmentOf: () => undefined },
    scopeOf: scopes.scopeOf
  } as unknown as AgentOperationParts
  const asked = askOperation(parts, boardShow)({}, page).then(
    () => 'beantwortet',
    (error: unknown) => failureOf(error).kind
  )
  return { scopes, page, asked, off }
}

describe('Die Erweiterung geht aus, während ein Fenster fragt', () => {
  it('ist ein unerwarteter Fehler, solange das Fenster da ist', async () => {
    const { asked, off } = world()
    off()
    expect(await asked).toBe('unexpected')
  })

  it.each([
    ['schließt', undefined],
    ['neu lädt', 'reload']
  ] as const)('ist nichts für das Protokoll, wenn das Fenster vorher %s', async (_name, how) => {
    const { scopes, page, asked, off } = world()
    scopes.endScopeOf(page, how)
    // Nach dem Neuladen hat dasselbe Fenster schon wieder einen Bereich.
    scopes.scopeOf(page)
    off()
    expect(await asked).toBe('gone')
  })
})

describe('Scheitert etwas, während das Fenster geht', () => {
  it.each(['operation-failed', 'write-failed', 'access-revoked'])(
    'bleibt „%s“ ein Fehler im Protokoll',
    async (reason) => {
      const { scopes, page, asked, off } = world(reason)
      scopes.endScopeOf(page)
      off()
      expect(await asked).toBe('unexpected')
    }
  )
})
