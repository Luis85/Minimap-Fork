/** Auch wenn das Fenster nach dem Start verschwindet, räumt der Kern nur die übergebene Fassung ab. */
import { expect, it, vi, onTestFinished } from 'vitest'
import { withNativeDrafts } from '@src/main/adapters/app-data/native-drafts'
import { storedFile } from '@src/main/adapters/app-data/call-files'
import { APP_FILES } from '@src/main/ports/app-data'
import { absolutePath } from '@src/shared/brands'
import { testNativeSessions } from '@tests/fakes/native-registry'
import { testSessionRegister } from '@tests/fakes/session-service'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { memoryAppData } from '@tests/fakes/app-data'
import { memoryHistory } from '@tests/fakes/native-history'

function open(appData: ReturnType<typeof memoryAppData>['appData']) {
  const service = testSessionRegister(storedFile(appData, APP_FILES.sessionRegister), { error: vi.fn() })
  const history = withNativeDrafts(memoryHistory(appData), appData)
  const provider = fakeNativeProvider('complete')
  const sessions = testNativeSessions(
    history,
    provider,
    fakeNativeFolders(),
    undefined,
    undefined,
    service.ownership,
    [],
    { sessionRegister: service }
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
