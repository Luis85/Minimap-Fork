/** Wiederaufnahme einer noch leeren Vorbereitung über die Fensterroute. */
import { expect, it, vi, onTestFinished } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { memoryAppData } from '@tests/fakes/app-data'
import { native } from '@src/shared/contract/native'
import { routeNative } from '@src/main/ipc/routes/native'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { fakePage } from '@tests/fakes/connection'
import { deferred } from '@tests/support/deferred'
import { routeHarness } from '@tests/support/route-harness'
import { openDraftSessions } from '../../sessions/session-drafts.testutil'

function form() {
  const allows = vi.fn(() => true)
  const { sessions, provider, service } = openDraftSessions(memoryAppData().appData, allows)
  const root = absolutePath('/repo')
  const scopes = createConnectionScopes(vi.fn())
  onTestFinished(() => {
    scopes.dispose()
    sessions.dispose()
  })
  const { call } = routeHarness((router) =>
    routeNative(router, sessions, { environmentOf: () => ({ path: root, name: 'Test' }) }, scopes.scopeOf)
  )
  const a = fakePage(1)
  const b = fakePage(2)
  const input = { providerId: 'fake', composer: 'pr:5', revision: 'A', folder: 'root' }
  const draft = { text: 'Auftrag', revision: input.revision, quote: '', items: [], references: [] }
  expect(sessions.composerDraft(root, input.composer, { previous: null, draft })).toEqual({ value: draft })
  const original = provider.open.bind(provider)
  const opening = vi.spyOn(provider, 'open')
  return { a, b, scopes, call, input, opening, original, allows, sessions, service, root, draft }
}

async function preparedForm() {
  const handles = form()
  const { call, input, a, service } = handles
  const first = await call(native.open, input, a)
  if ('reason' in first) throw Error(first.reason)
  const id = first.value.snapshot.sessionId
  expect(service.read.get(id)).toMatchObject({ lifecycle: 'live', writer: { by: 'native' } })
  return { ...handles, id, first }
}

it('gibt nur der neu geladenen Seite die eigene leere Vorbereitung genau einmal zurück', async () => {
  const { a, b, scopes, call, input, first, opening } = await preparedForm()
  expect(await call(native.open, input, a)).toEqual({ reason: 'busy' })
  scopes.endScopeOf(a, 'reload')
  expect(await call(native.open, input, b)).toEqual({ reason: 'busy' })
  const both = await Promise.all([call(native.open, input, a), call(native.open, input, a)])
  expect(both).toContainEqual(first)
  expect(both).toContainEqual({ reason: 'busy' })
  expect(opening).toHaveBeenCalledOnce()
  const sessionId = first.value.snapshot.sessionId
  expect(
    await call(
      native.start,
      {
        sessionId,
        commandId: 'einmal',
        prompt: 'Auftrag',
        references: [],
        options: { profile: 'read-only', model: 'm', effort: null }
      },
      a
    )
  ).toHaveProperty('value')
})

it('erkennt die Vorbereitung auch wenn der Anbieter erst nach dem Neuladen öffnet', async () => {
  const { a, scopes, call, input, opening, original } = form()
  const entered = deferred<void>()
  const release = deferred<void>()
  opening.mockImplementationOnce(async (...args) => {
    entered.resolve()
    await release.promise
    return original(...args)
  })
  const pending = call(native.open, input, a)
  await Promise.race([entered.promise, pending])
  scopes.endScopeOf(a, 'reload')
  release.resolve()
  expect(await pending).toEqual({ reason: 'missing' })
  expect(await call(native.open, input, a)).toHaveProperty('value')
  expect(opening).toHaveBeenCalledOnce()
})

it('prüft nach dem Neuladen die Rechte neu und behält die Vorbereitung bei Ablehnung', async () => {
  const { a, allows, scopes, call, input, first, opening } = await preparedForm()
  scopes.endScopeOf(a, 'reload')
  allows.mockReturnValue(false)
  expect(await call(native.open, input, a)).toEqual({ reason: 'permission-required' })
  allows.mockReturnValue(true)
  expect(await call(native.open, input, a)).toEqual(first)
  expect(opening).toHaveBeenCalledOnce()
})

it.each(['übergeben', 'beobachtet', 'Erlaubnis', 'geschlossen', 'Verlauf', 'neuer Text', 'gleiche Revision'])(
  'gibt die Vorbereitung nicht erneut aus (%s)',
  async (mode) => {
    const { a, b, scopes, call, input, id, service, sessions, root, draft, opening } = await preparedForm()
    if (mode === 'übergeben') expect(service.commands.markFirst(id, 'A')).toBe(true)
    if (mode === 'beobachtet') expect(await call(native.snapshot, id, b)).toHaveProperty('value')
    if (mode === 'Erlaubnis')
      expect(await call(native.allowAll, { sessionId: id, on: true }, a)).toEqual({ value: true })
    if (mode === 'Verlauf') {
      const item = sessions.find(root, id)
      if ('reason' in item) throw Error(item.reason)
      item.value.entry.conversation.history.push({ commandId: 'schon', prompt: 'Auftrag', references: [], events: [] })
    }
    const changed = mode === 'neuer Text' || mode === 'gleiche Revision'
    const next = { ...draft, revision: mode === 'neuer Text' ? 'B' : 'A', text: 'Mehr' }
    if (changed)
      expect(sessions.composerDraft(root, input.composer, { previous: 'A', draft: next })).toEqual({ value: next })
    if (mode === 'geschlossen') scopes.endScopeOf(a)
    else scopes.endScopeOf(a, 'reload')
    expect(await call(native.open, input, a)).toEqual({ reason: 'busy' })
    expect(opening).toHaveBeenCalledOnce()
    if (changed) expect(sessions.composerDraft(root, input.composer)).toEqual({ value: next })
  }
)
