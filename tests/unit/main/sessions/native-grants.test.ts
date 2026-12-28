import { jsonNativeHistory } from '@src/main/adapters/app-data/native-history'
import { expect, it } from 'vitest'
import { parse } from 'valibot'
import { actionId, nativeRequestId as requestId } from '@src/shared/sessions/native-values'
import { absolutePath } from '@src/shared/brands'
import { testNativeSessions as createNativeSessions } from '@tests/fakes/native-registry'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { nativeStatus, openRequests } from '@src/shared/sessions/native-session'
import { approvalRun } from './approval-run'

const root = absolutePath('/a')

it('erlaubt eine Dateiänderung für die Session und schickt dem Anbieter nur ein einfaches „approve“', async () => {
  const { item, answer, request, decisions } = await approvalRun()
  const first = request('a')
  expect(await item.answer({ ...first, decision: 'approve-session' })).toEqual({ value: true })
  expect(answer).toHaveBeenCalledWith({ ...first, decision: 'approve' })
  expect(decisions()).toEqual(['approve-session'])
  expect(item.grants()).toEqual([{ kind: 'file' }])
})

it('gibt weitere Dateiänderungen über dieselbe Prüfung frei wie ein Klick, Befehle damit nicht', async () => {
  const { item, answer, readText, request, settled, decisions } = await approvalRun()
  await item.answer({ ...request('a'), decision: 'approve-session' })
  readText.mockClear()
  const second = request('b')
  await settled()
  expect(answer).toHaveBeenLastCalledWith({ ...second, decision: 'approve' })
  expect(readText).toHaveBeenCalled()
  expect(decisions()).toEqual(['approve-session', 'approve-session'])
  request('c', 'command')
  await settled()
  expect(answer).toHaveBeenCalledTimes(2)
  expect(item.snapshot).toMatchObject({ pending: [{ kind: 'command' }] })
})

it('gibt für die Session nur genau denselben Befehl frei, jeder andere fragt', async () => {
  const { item, answer, request, settled } = await approvalRun()
  const first = request('c', 'command')
  expect(await item.answer({ ...first, decision: 'approve-session' })).toEqual({ value: true })
  expect(item.grants()).toEqual([{ kind: 'command', command: first.subject }])
  const again = request('d', 'command', undefined, undefined, first.subject)
  await settled()
  expect(answer).toHaveBeenLastCalledWith({ ...again, decision: 'approve' })
  request('e', 'command', undefined, undefined, first.subject + ' && rm -rf build')
  await settled()
  expect(answer).toHaveBeenCalledTimes(2)
  expect(item.snapshot).toMatchObject({ pending: [{ kind: 'command' }] })
})

it('gibt einen erlaubten Befehl ohne Shell im Lauf nicht frei', async () => {
  const { item, answer, request } = await approvalRun(undefined, false)
  const refused = { reason: 'unsupported' }
  expect(await item.answer({ ...request('c', 'command'), decision: 'approve-session' })).toEqual(refused)
  expect(answer).not.toHaveBeenCalled()
  expect(item.grants()).toEqual([])
})

it('lässt eine Folgeanfrage ohne aktuelles Recht offen und fragt dann wieder', async () => {
  let allowed = true
  const { item, answer, request, settled } = await approvalRun(() => allowed)
  await item.answer({ ...request('a'), decision: 'approve-session' })
  allowed = false
  request('b')
  await settled()
  expect(answer).toHaveBeenCalledOnce()
  expect(item.snapshot).toMatchObject({ pending: [{ kind: 'file' }] })
})

it('übernimmt ein „approve-session“ des Anbieters ohne eigene Antwort nur als einfache Freigabe', async () => {
  const { item, request, emit, next, decisions } = await approvalRun()
  const first = request('a')
  emit({
    ...next(),
    kind: 'resolved',
    decision: 'approve-session',
    requestId: first.requestId,
    actionId: first.actionId
  })
  expect(decisions()).toEqual(['approve'])
  expect(item.grants()).toEqual([])
})

it('hält die Erlaubnis über das Laufende hinaus, speichert sie nie und verwirft sie beim Schließen', async () => {
  const { item, data, request, emit, next, sessionId } = await approvalRun()
  await item.answer({ ...request('a'), decision: 'approve-session' })
  emit({ ...next(), kind: 'completed' })
  expect(item.snapshot.phase).toBe('free')
  expect(item.grants()).toEqual([{ kind: 'file' }])
  const stored = JSON.stringify([data.read('native-sessions.json'), data.read('native-sessions-tail.json')])
  expect(stored).toContain('approve-session')
  expect(stored).not.toMatch(/grant/i)
  const restarted = createNativeSessions(jsonNativeHistory(data), fakeNativeProvider('wait'), fakeNativeFolders()).find(
    root,
    sessionId
  )
  expect(restarted).toMatchObject({ value: expect.anything() })
  if ('value' in restarted) expect(restarted.value.grants()).toEqual([])
  expect(await item.close()).toEqual({ value: true })
  expect(item.grants()).toEqual([])
})

it('erlaubt ein Werkzeug für die Session und gibt nur weitere Aufrufe desselben Werkzeugs frei (ollama-integration/11)', async () => {
  const { item, answer, request, settled, decisions } = await approvalRun()
  const first = request('a', 'tool', 'docs__search')
  expect(await item.answer({ ...first, decision: 'approve' })).toEqual({ value: true })
  expect(item.grants()).toEqual([])
  const second = request('b', 'tool', 'docs__search')
  expect(await item.answer({ ...second, decision: 'approve-session' })).toEqual({ value: true })
  expect(answer).toHaveBeenLastCalledWith({ ...second, decision: 'approve' })
  expect(item.grants()).toEqual([{ kind: 'tool', name: 'docs__search' }])
  const third = request('c', 'tool', 'docs__search')
  await settled()
  expect(answer).toHaveBeenLastCalledWith({ ...third, decision: 'approve' })
  request('d', 'tool', 'docs__fetch')
  await settled()
  expect(answer).toHaveBeenCalledTimes(3)
  expect(item.snapshot).toMatchObject({ pending: [{ kind: 'tool', tool: 'docs__fetch' }] })
  expect(decisions()).toEqual(['approve', 'approve-session', 'approve-session'])
})

it('gibt ein Werkzeug nach geändertem Servereintrag nicht mehr ohne Klick frei (G35)', async () => {
  const { item, answer, request, settled } = await approvalRun()
  const first = request('a', 'tool', 'docs__search', 'a1b2c3d4e5f6')
  expect(await item.answer({ ...first, decision: 'approve-session' })).toEqual({ value: true })
  expect(item.grants()).toEqual([{ kind: 'tool', name: 'docs__search', serverEntry: 'a1b2c3d4e5f6' }])
  request('b', 'tool', 'docs__search', 'a1b2c3d4e5f6')
  await settled()
  expect(answer).toHaveBeenCalledTimes(2)
  request('c', 'tool', 'docs__search', '0f0f0f0f0f0f')
  await settled()
  expect(answer).toHaveBeenCalledTimes(2)
  expect(item.snapshot).toMatchObject({
    pending: [{ kind: 'tool', tool: 'docs__search', serverEntry: '0f0f0f0f0f0f' }]
  })
  // Die neue Erlaubnis ersetzt die erloschene desselben Werkzeugs.
  const fourth = request('d', 'tool', 'docs__search', '0f0f0f0f0f0f')
  expect(await item.answer({ ...fourth, decision: 'approve-session' })).toEqual({ value: true })
  expect(item.grants()).toEqual([{ kind: 'tool', name: 'docs__search', serverEntry: '0f0f0f0f0f0f' }])
})

it('verweigert „Für diese Session erlauben“ für ein Werkzeug ohne Namen', async () => {
  const { item, answer, request } = await approvalRun()
  expect(await item.answer({ ...request('a', 'tool'), decision: 'approve-session' })).toEqual({
    reason: 'unsupported'
  })
  expect(answer).not.toHaveBeenCalled()
})

it('gibt mit „Alles erlauben“ auch Offenes frei und fragt weiter nach', async () => {
  const { item, answer, request, emit, next, settled } = await approvalRun()
  const waiting = request('a', 'command', undefined, undefined, 'npm test')
  expect(item.allowAll(true)).toEqual({ value: true })
  await settled()
  expect(answer).toHaveBeenLastCalledWith({ ...waiting, decision: 'approve' })
  for (const [id, kind] of [
    ['b', 'command'],
    ['c', 'file'],
    ['d', 'tool']
  ] as const) {
    request(id, kind)
    await settled()
  }
  expect(answer).toHaveBeenCalledTimes(4)
  expect(item.grants()).toEqual([{ kind: 'all' }])
  emit({
    ...next(),
    kind: 'requested',
    request: { requestId: parse(requestId, 'q'), actionId: parse(actionId, 'q'), kind: 'question', subject: 'Wie?' }
  })
  await settled()
  expect(answer).toHaveBeenCalledTimes(4)
  expect(item.snapshot).toMatchObject({ pending: [{ kind: 'question' }] })
})

// remote-control/57
it('hält „Alles erlauben“ über Ende und Neustart, bis „Wieder fragen“ es zurücknimmt', async () => {
  const { item, data, emit, next, sessionId } = await approvalRun()
  const again = () => {
    const sessions = createNativeSessions(jsonNativeHistory(data), fakeNativeProvider('wait'), fakeNativeFolders())
    const found = sessions.find(root, sessionId)
    if ('reason' in found) throw new Error(found.reason)
    return found.value
  }
  item.allowAll(true)
  emit({ ...next(), kind: 'completed' })
  await item.close()
  expect(item.grants()).toEqual([{ kind: 'all' }])
  const later = again()
  expect(later.grants()).toEqual([{ kind: 'all' }])
  // Auch an einem beendeten Chat: Wer es zurücknimmt, muss ihn dafür nicht fortsetzen.
  expect(later.allowAll(false)).toEqual({ value: true })
  expect(later.grants()).toEqual([])
  expect(again().grants()).toEqual([])
})

// remote-control/66
it('erlaubt lesende Befehle selbst, ohne sich etwas zu merken, und fragt bei jedem anderen', async () => {
  const { item, answer, request, settled } = await approvalRun()
  const reading = request('a', 'command', undefined, undefined, 'git status')
  await settled()
  expect(answer).toHaveBeenLastCalledWith({ ...reading, decision: 'approve' })
  expect(item.grants()).toEqual([])
  request('b', 'command', undefined, undefined, 'git status; rm a')
  await settled()
  expect(answer).toHaveBeenCalledTimes(1)
  expect(openRequests(item.snapshot)).toHaveLength(1)
})

it('fragt nach „Wieder fragen“ erneut', async () => {
  const { item, answer, request, settled } = await approvalRun()
  item.allowAll(true)
  item.allowAll(false)
  expect(item.grants()).toEqual([])
  const open = request('a', 'command')
  await settled()
  expect(answer).not.toHaveBeenCalled()
  item.allowAll(true)
  await settled()
  expect(answer).toHaveBeenCalledWith({ ...open, decision: 'approve' })
})

it('gibt mit „Alles erlauben“ keinen Befehl frei, wenn der Lauf keine Shell hat oder das Recht fehlt', async () => {
  const without = await approvalRun(undefined, false)
  without.item.allowAll(true)
  without.request('a', 'command')
  await without.settled()
  expect(without.answer).not.toHaveBeenCalled()
  let allowed = true
  const barred = await approvalRun(() => allowed)
  barred.item.allowAll(true)
  allowed = false
  barred.request('b', 'command')
  await barred.settled()
  expect(barred.answer).not.toHaveBeenCalled()
})

// remote-control/56: Eine schon erlaubte Anfrage erschien rund 100 ms als Frage, und die Knöpfe sprangen.
it('stellt dem Nutzer keine Anfrage, die Minimap selbst beantwortet', async () => {
  const { item, request, settled } = await approvalRun()
  item.allowAll(true)
  const seen: string[] = []
  item.subscribe(() => seen.push(nativeStatus(item.snapshot)))
  request('a', 'command')
  await settled()
  expect(new Set(seen)).toEqual(new Set(['running']))
  expect(item.snapshot).toMatchObject({ pending: [] })
})

it('stellt sie doch, wenn die Freigabe scheitert, und lässt eine laufende Antwort des Nutzers gelten', async () => {
  let allowed = true
  const barred = await approvalRun(() => allowed)
  allowed = false
  barred.item.allowAll(true)
  // Auch die Listen erfahren es, sonst stünde dort weiter „arbeitet“.
  const listed: string[] = []
  barred.registry.overview.onChanged(() => listed.push(nativeStatus(barred.item.snapshot)))
  barred.request('a', 'command')
  await barred.settled()
  expect(listed.at(-1)).toBe('needs-you')
  expect(openRequests(barred.item.snapshot)).toHaveLength(1)
  expect(nativeStatus(barred.item.snapshot)).toBe('needs-you')

  const { item, request, settled } = await approvalRun()
  const answering = item.answer({ ...request('b', 'command'), decision: 'approve' })
  item.allowAll(true)
  expect(await answering).toEqual({ value: true })
  await settled()
  expect(item.snapshot).toMatchObject({ pending: [] })
})

// remote-control/364: Der Anbieter meldet die Anfrage erst mit dem Ergebnis des Befehls als erledigt.
it('stellt eine beantwortete Anfrage nicht mehr, während der Befehl noch läuft', async () => {
  const { item, registry, answer, request } = await approvalRun()
  answer.mockResolvedValue({ value: true })
  const asked = request('a', 'command')
  const listed: string[] = []
  registry.overview.onChanged(() => listed.push(nativeStatus(item.snapshot)))
  expect(nativeStatus(item.snapshot)).toBe('needs-you')
  expect(await item.answer({ ...asked, decision: 'approve' })).toEqual({ value: true })
  expect(openRequests(item.snapshot)).toEqual([])
  expect(listed.at(-1)).toBe('running')
  // Bis zum Ergebnis bleibt sie im Lauf vermerkt; eine nächste Anfrage steht wieder da.
  expect(item.snapshot).toMatchObject({ pending: [{ requestId: 'a' }] })
  request('b', 'command')
  expect(openRequests(item.snapshot).map(({ requestId }) => requestId)).toEqual(['b'])
})

it('nimmt dieselbe Antwort noch einmal ohne Fehler an, schickt sie aber nur einmal; eine andere nicht', async () => {
  const { item, answer, request } = await approvalRun()
  answer.mockResolvedValue({ value: true })
  const asked = request('a', 'command')
  const twice = [item.answer({ ...asked, decision: 'approve' }), item.answer({ ...asked, decision: 'approve' })]
  expect(await Promise.all(twice)).toEqual([{ value: true }, { value: true }])
  expect(await item.answer({ ...asked, decision: 'approve' })).toEqual({ value: true })
  expect(await item.answer({ ...asked, decision: 'approve' }, () => false)).toEqual({ reason: 'permission-required' })
  expect(await item.answer({ ...asked, decision: 'deny' })).toEqual({ reason: 'busy' })
  expect(answer).toHaveBeenCalledOnce()
})

it('lässt die Anfrage offen, wenn der Anbieter die Antwort nicht annimmt', async () => {
  const { item, answer, request } = await approvalRun()
  answer.mockResolvedValue({ reason: 'connection-lost' })
  expect(await item.answer({ ...request('a', 'command'), decision: 'approve' })).toEqual({ reason: 'connection-lost' })
  expect(openRequests(item.snapshot)).toHaveLength(1)
  expect(nativeStatus(item.snapshot)).toBe('needs-you')
})

it('stellt nach einem Abriss auch eine schon beantwortete Anfrage wieder', async () => {
  const { item, provider, answer, request, emit, settled } = await approvalRun()
  answer.mockResolvedValue({ value: true })
  provider.recover = async (before) => ({ value: before })
  await item.answer({ ...request('a', 'command'), decision: 'approve' })
  expect(openRequests(item.snapshot)).toEqual([])
  emit({ kind: 'connection-lost', sessionId: item.snapshot.sessionId, sequence: item.snapshot.sequence + 1 })
  await settled()
  expect(openRequests(item.snapshot)).toHaveLength(1)
})
