/** Auch wenn das Fenster nach dem Start verschwindet, räumt der Kern nur die übergebene Fassung ab. */
import { expect, it, vi, onTestFinished } from 'vitest'
import { withNativeDrafts } from '@src/main/adapters/app-data/native-drafts'
import { storedFile } from '@src/main/adapters/app-data/call-files'
import { APP_FILES } from '@src/main/ports/app-data'
import { native } from '@src/shared/contract/native'
import { createSessionEvents } from '@src/main/sessions/session-events'
import { routeNative } from '@src/main/ipc/routes/native'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { fakePage } from '@tests/fakes/connection'
import { deferred } from '@tests/support/deferred'
import { routeHarness } from '@tests/support/route-harness'
import { absolutePath } from '@src/shared/brands'
import { testNativeSessions } from '@tests/fakes/native-registry'
import { testSessionRegister } from '@tests/fakes/session-service'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { memoryAppData } from '@tests/fakes/app-data'
import { memoryHistory } from '@tests/fakes/native-history'

function open(appData: ReturnType<typeof memoryAppData>['appData'], allows?: () => boolean) {
  const service = testSessionRegister(storedFile(appData, APP_FILES.sessionRegister), { error: vi.fn() })
  const history = withNativeDrafts(memoryHistory(appData), appData)
  const provider = fakeNativeProvider('complete')
  const sessions = testNativeSessions(
    history,
    provider,
    fakeNativeFolders(),
    undefined,
    allows,
    service.ownership,
    [],
    {
      sessionRegister: service,
      sessions: allows
        ? createSessionEvents({ sessionRegister: service, sink: undefined, environments: () => [] })
        : undefined
    }
  )
  return { service, history, sessions, provider }
}
it.each(['Schreibfehler nach Neustart', 'PR', 'erneut', 'geändert', 'Schreibfehler', 'Schreibfehler mit Änderung'])(
  'löscht nach Start nur die bestätigte Fassung (%s)',
  async (mode) => {
    const { appData } = memoryAppData()
    const { service, history, sessions } = open(appData)
    let current = sessions
    onTestFinished(() => current.dispose())
    const root = absolutePath('/repo')
    const composer = 'pr:5'
    const draft = { text: 'Test', revision: 'A', quote: '', items: [], references: [] }
    expect(sessions.composerDraft(root, composer, { previous: null, draft })).toEqual({ value: draft })
    const request = mode === 'erneut' ? { composer, restore: true } : { composer, revision: draft.revision }
    const opened = await sessions.open(root, undefined, undefined, undefined, undefined, request)
    if ('reason' in opened) throw Error(opened.reason)
    const { sessionId } = opened.value.snapshot
    const found = sessions.find(root, sessionId)
    if ('reason' in found) throw Error(found.reason)
    if (mode === 'erneut') {
      expect(service.commands.markFirst(sessionId)).toBe(true)
      found.value.entry.conversation.history.push({
        commandId: 'abgerissen',
        prompt: 'Test',
        references: [],
        events: []
      })
      expect(sessions.composerDraft(root, composer)).toEqual({ value: { ...draft, dispatchUnclear: true } })
    }
    const newer = { ...draft, revision: 'B', text: 'noch nicht gesendet' }
    if (mode === 'geändert')
      expect(sessions.composerDraft(root, composer, { previous: 'A', draft: newer })).toEqual({ value: newer })
    const clear = vi.spyOn(history.drafts!, 'clear')
    const failed = mode.startsWith('Schreibfehler')
    if (failed) clear.mockReturnValueOnce({ reason: 'storage' })
    const send = (commandId: string) =>
      found.value.start({
        commandId,
        sessionId,
        prompt: 'Test',
        references: [],
        options: { profile: 'read-only', model: 'm', effort: null }
      })
    expect(await send('jetzt')).toHaveProperty('value')
    expect(await send('weiter')).toHaveProperty('value')
    expect(clear).toHaveBeenCalledOnce()
    if (mode === 'Schreibfehler mit Änderung')
      expect(sessions.composerDraft(root, composer, { previous: 'A', draft: newer })).toEqual({ value: newer })
    const expected = mode === 'geändert' || mode === 'Schreibfehler mit Änderung' ? newer : null
    if (mode === 'Schreibfehler nach Neustart') {
      sessions.dispose()
      current = open(appData).sessions
    }
    expect(current.composerDraft(root, composer)).toEqual({ value: expected })
    expect(history.drafts!.read(root, composer)).toEqual({ value: expected ?? undefined })
  }
)

it('behält beim Tippen während des Anbieterstarts nur den neuen Chatentwurf', async () => {
  const { appData } = memoryAppData()
  const { sessions, provider, history, service } = open(appData)
  onTestFinished(() => sessions.dispose())
  const root = absolutePath('/repo')
  const composer = 'übergabe'
  const draft = { text: 'Auftrag', revision: 'A', quote: '', items: [], references: [] }
  expect(sessions.composerDraft(root, composer, { previous: null, draft })).toEqual({ value: draft })
  const opened = await sessions.open(root, undefined, undefined, undefined, undefined, { composer, restore: true })
  if ('reason' in opened) throw Error(opened.reason)
  const { sessionId } = opened.value.snapshot
  const found = sessions.find(root, sessionId)
  if ('reason' in found) throw Error(found.reason)
  const next = { ...draft, revision: 'B', text: 'Neue Frage' }
  const start = provider.start.bind(provider)
  vi.spyOn(provider, 'start').mockImplementationOnce((input) => {
    expect(sessions.composerDraft(root, composer)).toEqual({ value: { ...draft, dispatchUnclear: true } })
    expect(sessions.composerDraft(root, composer, { previous: 'A', draft: { ...draft, revision: 'C' } })).toEqual({
      reason: 'busy'
    })
    expect(sessions.saveDraft(root, { sessionId, previous: 'A', draft: next })).toEqual({ value: true })
    return start(input)
  })
  expect(
    await found.value.start({
      commandId: 'erste',
      sessionId,
      prompt: draft.text,
      references: [],
      options: { profile: 'read-only', model: 'm', effort: null }
    })
  ).toHaveProperty('value')
  expect(found.value.entry.draft).toEqual(next)
  expect(history.drafts!.read(root, composer)).toEqual({ value: undefined })
  expect(service.read.get(sessionId)?.origin.composerRevision).toBe('A')
})

async function uncertain() {
  const { appData } = memoryAppData()
  const { sessions, provider } = open(appData)
  onTestFinished(() => sessions.dispose())
  const root = absolutePath('/repo')
  const composer = 'pr:5'
  const draft = { text: 'Auftrag', revision: 'A', quote: '', items: [], references: [] }
  expect(sessions.composerDraft(root, composer, { previous: null, draft })).toEqual({ value: draft })
  const launch = (revision: string) =>
    sessions.open(root, undefined, undefined, undefined, undefined, { composer, revision })
  const opened = await launch('A')
  if ('reason' in opened) throw Error(opened.reason)
  const { sessionId } = opened.value.snapshot
  const found = sessions.find(root, sessionId)
  if ('reason' in found) throw Error(found.reason)
  vi.spyOn(provider, 'start').mockResolvedValueOnce({ reason: 'unclear' })
  await found.value.start({
    commandId: 'erste',
    sessionId,
    prompt: draft.text,
    references: [],
    options: { profile: 'read-only', model: 'm', effort: null }
  })
  return { sessions, appData, root, composer, draft, launch, provider }
}

it('kennzeichnet den unbestätigten Versand auch nach einem Neustart ohne den Entwurf zu ändern', async () => {
  const { sessions, appData, root, composer, draft } = await uncertain()
  const expected = { value: { ...draft, dispatchUnclear: true } }
  expect(sessions.composerDraft(root, composer)).toEqual(expected)
  sessions.dispose()
  const next = open(appData)
  onTestFinished(() => next.sessions.dispose())
  expect(next.sessions.composerDraft(root, composer)).toEqual(expected)
  expect(next.history.drafts!.read(root, composer)).toEqual({ value: draft })
})

it('erlaubt bei unbestätigtem Versand nur eine geänderte Eingabe', async () => {
  const { sessions, root, composer, draft, launch } = await uncertain()
  const change = (text: string) =>
    sessions.composerDraft(root, composer, { previous: 'A', draft: { ...draft, revision: 'B', text } })
  expect(change(' Auftrag\n')).toEqual({ reason: 'busy' })
  expect(change('Neuer Auftrag')).toHaveProperty('value')
  expect(sessions.composerDraft(root, composer)).toEqual({ value: { ...draft, revision: 'B', text: 'Neuer Auftrag' } })
  expect(await launch('B')).toHaveProperty('value')
})

it('öffnet dieselbe übergebene Revision nicht zweimal', async () => {
  const { launch, provider } = await uncertain()
  const spy = vi.spyOn(provider, 'open')
  expect(await launch('A')).toEqual({ reason: 'busy' })
  expect(spy).not.toHaveBeenCalled()
})

function form() {
  const allows = vi.fn(() => true)
  const { sessions, provider, service } = open(memoryAppData().appData, allows)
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
