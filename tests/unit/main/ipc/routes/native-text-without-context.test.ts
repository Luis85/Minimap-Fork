/** Textaufträge bei gestörtem Bestand der Arbeitsstände, vom Fenster bis zum Anbieter. */
import { describe, expect, it, vi } from 'vitest'
import { native } from '@src/shared/contract/native'
import { prepareAttachment, reservedWithoutHistory, setup, usedWithoutHistory } from './native-context-world'

describe.each(['storage', 'corrupt', 'unsupported-version'] as const)('Arbeitsstände melden %s', (reason) => {
  it('sendet nur den Text und prüft Wiederholungen weiterhin am Verlauf', async () => {
    const { a, call, provider, store, draft } = await setup()
    const { workContext: _base, ...plain } = draft
    vi.spyOn(store, 'bind').mockResolvedValue({ reason })
    vi.spyOn(store, 'commandUses').mockResolvedValue({ reason })
    const start = vi.spyOn(provider, 'start')
    const accepted = await call(native.start, plain, a)
    expect(accepted).toMatchObject({
      value: { history: [{ commandId: plain.commandId, prompt: plain.prompt, references: [], contextOmitted: true }] }
    })
    expect(await call(native.start, plain, a)).toStrictEqual(accepted)
    expect(await call(native.start, { ...plain, prompt: 'Anders' }, a)).toStrictEqual({ reason: 'wrong-request' })
    expect(start).toHaveBeenCalledOnce()
    expect(start.mock.calls[0]![0]).toMatchObject({ prompt: plain.prompt, references: [] })
    expect(start.mock.calls[0]![0].contents).toBeUndefined()
  })

  it.each(['bind', 'commandUses'] as const)(
    'verweigert Arbeitsstand, Anhang und Verweis bei Fehler in %s',
    async (method) => {
      const { a, call, provider, store, draft } = await setup()
      const { workContext: _base, ...plain } = draft
      vi.spyOn(store, method).mockResolvedValue({ reason })
      const start = vi.spyOn(provider, 'start')
      const attachments = [{ name: 'Notiz.md', text: 'Notiz' }]
      const file = { ...plain, attachments, references: [{ kind: 'attachment' as const, name: 'Notiz.md' }] }
      const references = [{ kind: 'quote' as const, text: 'Zitat' }]
      for (const input of [draft, file, { ...plain, attachments }, { ...plain, references }]) {
        expect(await call(native.start, input, a)).toStrictEqual({ reason: 'storage' })
      }
      expect(start).not.toHaveBeenCalled()
      expect(await call(native.snapshot, plain.sessionId, a)).toMatchObject({ value: { history: [] } })
    }
  )
})

describe.each(['Quelle', 'Übergabe'] as const)('Vorbereitete %s', (kind) => {
  it.each(['bind', 'commandUses'] as const)(
    'bleibt bei Ausfall von %s für den nächsten Auftrag erhalten',
    async (method) => {
      const app = await setup()
      const { a, call, provider, store, draft } = app
      const { workContext: _base, ...plain } = draft
      const { expectSent } = await prepareAttachment(app, kind)
      const start = vi.spyOn(provider, 'start')
      const broken = vi.spyOn(store, method).mockResolvedValueOnce({ reason: 'storage' })
      const accepted = await call(native.start, plain, a)
      expect(broken).toHaveBeenCalled()
      broken.mockRestore()
      expect(accepted).toMatchObject({
        value: { history: [{ commandId: plain.commandId, prompt: plain.prompt, contextOmitted: true }] }
      })
      expect(start.mock.calls[0]![0].references).toEqual([])
      expect(start.mock.calls[0]![0].contents).toBeUndefined()
      expect(await store.commandUses(plain.sessionId, plain.commandId)).toEqual({ value: [] })
      expect(await call(native.start, plain, a)).toStrictEqual(accepted)
      const next = { ...plain, commandId: 'two' }
      const sent = await call(native.start, next, a)
      expect(sent).toMatchObject({
        value: { history: [{ commandId: plain.commandId, contextOmitted: true }, { commandId: next.commandId }] }
      })
      expect(sent).not.toHaveProperty('value.history.1.contextOmitted')
      expect(start).toHaveBeenCalledTimes(2)
      expect(start.mock.calls[1]![0].contents).toHaveLength(1)
      await expectSent(next.commandId)
    }
  )

  it.each(['bind', 'commandUses'] as const)(
    'schützt die allein in SQLite belegte Nutzung nach einmaligem Fehler in %s',
    async (method) => {
      const { a, call, provider, store, draft, expectSent } = await usedWithoutHistory(kind)
      const { workContext: _base, ...plain } = draft
      const broken = vi.spyOn(store, method).mockResolvedValueOnce({ reason: 'storage' })
      const start = vi.spyOn(provider, 'start')
      expect(await call(native.start, plain, a)).toStrictEqual({ reason: 'unclear' })
      expect(broken).toHaveBeenCalled()
      expect(start).not.toHaveBeenCalled()
      await expectSent()
    }
  )
})

it('erkennt eine offene Vormerkung auch nach einmalig belegter Nutzungsabfrage', async () => {
  const { a, call, provider, store, draft } = await reservedWithoutHistory()
  const { workContext: _base, ...plain } = draft
  const uses = vi.spyOn(store, 'commandUses').mockResolvedValueOnce({ reason: 'busy' })
  const start = vi.spyOn(provider, 'start')
  expect(await call(native.start, plain, a)).toStrictEqual({ reason: 'busy' })
  expect(uses).toHaveBeenCalledTimes(2)
  expect(start).not.toHaveBeenCalled()
})

it('wiederholt die belegte Nutzungsabfrage einmal und sendet nur nach erfolgreicher Prüfung', async () => {
  const { a, call, provider, store, draft } = await setup()
  const { workContext: _base, ...plain } = draft
  const start = vi.spyOn(provider, 'start')
  const uses = vi.spyOn(store, 'commandUses').mockResolvedValue({ reason: 'busy' })
  expect(await call(native.start, plain, a)).toStrictEqual({ reason: 'busy' })
  expect(uses).toHaveBeenCalledTimes(2)
  expect(start).not.toHaveBeenCalled()
  uses.mockRestore()
  const retry = vi.spyOn(store, 'commandUses').mockResolvedValueOnce({ reason: 'busy' })
  const sent = await call(native.start, plain, a)
  expect(sent).toHaveProperty('value')
  expect(sent).not.toHaveProperty('value.history.0.contextOmitted')
  expect(retry).toHaveBeenCalledTimes(2)
  expect(start).toHaveBeenCalledOnce()
})

it('sendet nach Verbindungsverlust bei ausgefallener Nutzungsabfrage kein zweites Mal', async () => {
  const { a, call, provider, store, draft } = await setup()
  const { workContext: _base, ...plain } = draft
  const start = vi.spyOn(provider, 'start').mockResolvedValueOnce({ reason: 'connection-lost' })
  expect(await call(native.start, plain, a)).toStrictEqual({ reason: 'unclear' })
  vi.spyOn(store, 'commandUses').mockResolvedValue({ reason: 'storage' })
  expect(await call(native.start, plain, a)).toStrictEqual({ reason: 'unclear' })
  expect(await call(native.start, { ...plain, prompt: 'Neu' }, a)).toStrictEqual({ reason: 'wrong-request' })
  expect(start).toHaveBeenCalledOnce()
})

it('bestätigt einen schon mit Grundkontext gesendeten Auftrag bei Speicherausfall nicht als reinen Text', async () => {
  const { a, call, provider, store, draft } = await setup()
  const { workContext: _base, ...plain } = draft
  const start = vi.spyOn(provider, 'start')
  expect(await call(native.start, draft, a)).toHaveProperty('value')
  expect(start.mock.calls[0]![0].contents).toHaveLength(1)
  vi.spyOn(store, 'commandUses').mockResolvedValue({ reason: 'corrupt' })
  expect(await call(native.start, plain, a)).toStrictEqual({ reason: 'wrong-request' })
  expect(start).toHaveBeenCalledOnce()
})

describe.each(['Quelle', 'Übergabe'] as const)('Bereits erkannte Nutzung einer %s ohne Verlauf', (kind) => {
  it('sperrt die alte Kennung auch bei späterem Lesefehler und lässt neue Aufträge durch', async () => {
    const { a, call, provider, store, draft, expectSent } = await usedWithoutHistory(kind)
    const { workContext: _base, ...plain } = draft
    const start = vi.spyOn(provider, 'start')
    expect(await call(native.start, plain, a)).toStrictEqual({ reason: 'unclear' })
    vi.spyOn(store, 'commandUses').mockResolvedValue({ reason: 'storage' })
    expect(await call(native.start, plain, a)).toStrictEqual({ reason: 'unclear' })
    expect(start).not.toHaveBeenCalled()
    expect(await call(native.start, { ...plain, commandId: 'two' }, a)).toHaveProperty('value')
    expect(await call(native.start, { ...plain, prompt: 'Geändert' }, a)).toStrictEqual({ reason: 'unclear' })
    expect(start).toHaveBeenCalledOnce()
    expect(start.mock.calls[0]![0].references).toEqual([])
    await expectSent()
  })

  it('erkennt die Nutzung auch beim ersten Versuch mit nachträglich gewähltem Grundkontext', async () => {
    const { a, call, provider, store, draft, expectSent } = await usedWithoutHistory(kind)
    const start = vi.spyOn(provider, 'start')
    expect(await call(native.start, draft, a)).toStrictEqual({ reason: 'wrong-request' })
    vi.spyOn(store, 'commandUses').mockResolvedValue({ reason: 'corrupt' })
    const { workContext: _base, ...plain } = draft
    expect(await call(native.start, plain, a)).toStrictEqual({ reason: 'unclear' })
    expect(start).not.toHaveBeenCalled()
    await expectSent()
  })
})

it('löst die Sperre einer Vormerkung erst nach lesbarer Rücknahme', async () => {
  const { a, call, provider, store, projectId, draft, saving } = await reservedWithoutHistory()
  const { workContext, ...plain } = draft
  const start = vi.spyOn(provider, 'start')
  expect(await call(native.start, plain, a)).toStrictEqual({ reason: 'busy' })
  const broken = vi.spyOn(store, 'commandUses').mockResolvedValue({ reason: 'unsupported-version' })
  expect(await call(native.start, plain, a)).toStrictEqual({ reason: 'busy' })
  expect(await store.settleContext(projectId, workContext.id, plain.sessionId, plain.commandId, 'refused')).toEqual({
    value: true
  })
  expect(await call(native.start, plain, a)).toStrictEqual({ reason: 'busy' })
  broken.mockRestore()

  // Die Verwendung ist jetzt nachweislich leer. Der Chat scheitert noch vor der Übergabe.
  saving.broken = true
  expect(await call(native.start, plain, a)).toStrictEqual({ reason: 'storage' })
  expect(start).not.toHaveBeenCalled()
  saving.broken = false
  vi.spyOn(store, 'commandUses').mockResolvedValue({ reason: 'storage' })
  expect(await call(native.start, plain, a)).toHaveProperty('value')
  expect(start).toHaveBeenCalledOnce()
})

it.each(['sent', 'unclear'] as const)(
  'hält eine als %s erkannte Verwendung auch nach endgültiger Löschung des Arbeitsstands gesperrt',
  async (outcome) => {
    const { a, call, provider, store, projectId, draft } = await reservedWithoutHistory()
    const { workContext, ...plain } = draft
    const { sessionId, commandId } = plain
    const { id } = workContext
    expect(await store.settleContext(projectId, id, sessionId, commandId, outcome)).toEqual({ value: true })
    const start = vi.spyOn(provider, 'start')
    expect(await call(native.start, plain, a)).toStrictEqual({ reason: 'unclear' })

    const scope = await store.deletionScope(projectId, id)
    if ('reason' in scope) throw new Error(scope.reason)
    expect(await store.deleteContext(projectId, id, scope.value)).toEqual({ value: true })
    expect(await store.commandUses(sessionId, commandId)).toStrictEqual({ value: [] })
    const uses = vi.spyOn(store, 'commandUses').mockResolvedValueOnce({ reason: 'storage' })
    const reserve = vi.spyOn(store, 'reserveContext')
    expect(await call(native.start, plain, a)).toStrictEqual({ reason: 'unclear' })
    expect(uses).toHaveBeenCalledTimes(2)
    expect(await call(native.start, draft, a)).toStrictEqual({ reason: 'unclear' })
    expect(await call(native.start, plain, a)).toStrictEqual({ reason: 'unclear' })
    expect(reserve).not.toHaveBeenCalled()
    expect(start).not.toHaveBeenCalled()
    expect(await call(native.snapshot, sessionId, a)).toMatchObject({ value: { history: [] } })
  }
)

it.each(['Quelle', 'Übergabe'] as const)(
  'sendet bei von Anfang an unlesbarer Nutzung der %s und fehlendem Chatverlauf nur einmal den Text',
  async (kind) => {
    const { a, call, provider, store, draft, expectSent } = await usedWithoutHistory(kind)
    const { workContext: _base, ...plain } = draft
    expect(await call(native.snapshot, plain.sessionId, a)).toMatchObject({ value: { history: [] } })
    const uses = vi.spyOn(store, 'commandUses').mockResolvedValue({ reason: 'storage' })
    const start = vi.spyOn(provider, 'start')
    const accepted = await call(native.start, plain, a)
    expect(uses).toHaveBeenCalledTimes(2)
    expect(accepted).toMatchObject({
      value: { history: [{ commandId: plain.commandId, prompt: plain.prompt, references: [], contextOmitted: true }] }
    })
    expect(await call(native.start, plain, a)).toStrictEqual(accepted)
    expect(start).toHaveBeenCalledOnce()
    expect(start.mock.calls[0]![0]).toMatchObject({ prompt: plain.prompt, references: [] })
    expect(start.mock.calls[0]![0].contents).toBeUndefined()
    await expectSent()
  }
)

it('hält die offene Vormerkung nach endgültiger Löschung auch bei zunächst gestörter Abfrage gesperrt', async () => {
  const { a, call, provider, store, projectId, draft } = await reservedWithoutHistory()
  const { workContext, ...plain } = draft
  const { id } = workContext
  const start = vi.spyOn(provider, 'start')
  expect(await call(native.start, plain, a)).toStrictEqual({ reason: 'busy' })
  const scope = await store.deletionScope(projectId, id)
  if ('reason' in scope) throw new Error(scope.reason)
  expect(await store.deleteContext(projectId, id, scope.value)).toEqual({ value: true })
  expect(await store.commandUses(plain.sessionId, plain.commandId)).toStrictEqual({ value: [] })
  const uses = vi.spyOn(store, 'commandUses').mockResolvedValueOnce({ reason: 'storage' })
  const again = await call(native.start, plain, a)
  expect(uses).toHaveBeenCalledTimes(2)
  expect(start).not.toHaveBeenCalled()
  expect(again).toStrictEqual({ reason: 'unclear' })
  expect(await call(native.start, plain, a)).toStrictEqual({ reason: 'unclear' })
  expect(start).not.toHaveBeenCalled()
})

it.each([
  ['Arbeitsstand', 'storage'],
  ['Verweis', 'storage'],
  ['Arbeitsstand', 'busy']
] as const)('erkennt die Verwendung bei gestörter Bindung auch mit %s (%s)', async (part, reason) => {
  const { a, call, provider, store, draft, expectSent } = await usedWithoutHistory('Quelle')
  const { workContext: _base, ...plain } = draft
  const start = vi.spyOn(provider, 'start')
  const first = part === 'Verweis' ? { ...plain, references: [{ kind: 'quote' as const, text: 'Zitat' }] } : draft
  const binding = vi.spyOn(store, 'bind').mockResolvedValueOnce({ reason })
  expect(await call(native.start, first, a)).toStrictEqual({ reason })
  expect(binding).toHaveBeenCalled()
  const uses = vi.spyOn(store, 'commandUses').mockResolvedValue({ reason: 'storage' })
  const again = await call(native.start, plain, a)
  expect(uses).toHaveBeenCalledTimes(2)
  expect(start).not.toHaveBeenCalled()
  expect(again).toStrictEqual({ reason: 'unclear' })
  await expectSent()
})

it('wartet nach der Rücknahme auch auf den lesbaren Nachweis, dass der Arbeitsstand noch da ist', async () => {
  const { a, call, provider, store, projectId, draft } = await reservedWithoutHistory()
  const { workContext, ...plain } = draft
  const start = vi.spyOn(provider, 'start')
  expect(await call(native.start, plain, a)).toStrictEqual({ reason: 'busy' })
  expect(await store.settleContext(projectId, workContext.id, plain.sessionId, plain.commandId, 'refused')).toEqual({
    value: true
  })
  const scope = vi.spyOn(store, 'deletionScope').mockResolvedValueOnce({ reason: 'busy' })
  expect(await call(native.start, plain, a)).toStrictEqual({ reason: 'busy' })
  expect(scope).toHaveBeenCalledWith(projectId, workContext.id)
  expect(start).not.toHaveBeenCalled()
  expect(await call(native.start, plain, a)).toHaveProperty('value')
  expect(start).toHaveBeenCalledOnce()
})
