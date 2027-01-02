/** Lokale Sicherung, wenn eine Markdown-Datei trotz „Verwerfen“ offen bleibt (dateien/101). */
import { contract } from '@src/shared/contract'
import type { DraftReference } from '@src/shared/markdown-draft'
import { deferred } from '@tests/support/deferred'
import { afterEach, expect, it, vi } from 'vitest'
import { path, setup, tick } from './use-markdown-draft.discard.testutil'
import { text } from './use-preview-feed.testutil'

const next = { text: 'ZWEI', baseText: 'EINS', baseHash: 'h2' }

afterEach(() => vi.useRealTimers())

async function discardWhileSaving(move: boolean) {
  const view = await setup()
  const { api, edits, files, tabs, pane, current } = view
  const writing = deferred<void>()
  api.answer(contract.preview.save, async () => {
    await writing.promise
    return { ok: true, hash: 'h2' } as const
  })
  current().input('EINS')
  const saving = current().saveNow()
  await tick()
  expect(api.preview.save).toHaveBeenCalledOnce()
  const leaving = move ? tabs.closeTab(tabs.frontTab!.id) : files.showFile('Ziel.txt')
  await tick()
  expect(edits.asking).toBeUndefined()
  current().input('ZWEI')
  if (move) {
    expect(await tabs.moveToTab(pane)).toBe(true)
    current().detach()
    await view.showAgain(text('EINS', 'h2'))
  } else {
    files.showFileBeside('Ziel.txt')
    await tick()
    expect(tabs.paneOfFile('Ziel.txt')).toBeDefined()
  }
  writing.resolve()
  await saving
  await tick()
  edits.asking!.resolve('discard')
  expect(await leaving).toBe(true)
  await tick()
  expect(tabs.paneOfFile(path)).toBe(pane)
  expect(current().model.draft.value).toBe('ZWEI')
  expect(view.stored()).toBeNull()
  expect(current().guard.canAutoSave()).toBe(false)
  return view
}

it.each([
  { name: 'Umzug in einen anderen Tab', move: true },
  { name: 'Öffnen desselben Suchziels daneben', move: false }
])('sichert nach dem $name den erneut eingegebenen Text vor dem Abbau', async ({ move }) => {
  const { current, stored } = await discardWhileSaving(move)
  current().input('EINS')
  await tick()
  current().input('ZWEI')
  await vi.advanceTimersByTimeAsync(250)
  expect(current().guard.canAutoSave()).toBe(true)
  expect(stored()).toMatchObject(next)
  current().detach()
})

it('lässt beim erneuten Einhängen die Sicherung leer, bis der Nutzer wieder tippt', async () => {
  const { current, stored, showAgain } = await discardWhileSaving(true)
  current().detach()
  await showAgain(text('EINS', 'h2'))
  await vi.advanceTimersByTimeAsync(250)
  expect(stored()).toBeNull()
  current().input('ZWEI')
  await vi.advanceTimersByTimeAsync(250)
  expect(stored()).toMatchObject(next)
  current().detach()
})

it('schützt eine gleichlautende fremde Revision auch bei zwei Eingaben im selben Takt', async () => {
  const { current, stored, api } = await discardWhileSaving(false)
  await api.preview.writeMarkdownDraft({ path, expected: null, draft: next })
  const foreign = stored()
  expect(foreign).toMatchObject(next)
  current().input('EINS')
  current().input('ZWEI')
  await vi.advanceTimersByTimeAsync(250)
  expect(current().draft.failure.value).toBe('changed')
  expect(stored()).toEqual(foreign)
  current().detach()
})

it('nach „Neu laden“ und Wiederherstellen gilt das frühere Verwerfen nicht für den gleichlautenden Entwurf', async () => {
  const { current, stored, api, showAgain } = await discardWhileSaving(true)
  current().detach()
  await tick()
  const draft = { text: 'ZWEI', baseText: 'Anders', baseHash: 'h3' }
  await api.preview.writeMarkdownDraft({ path, expected: null, draft })
  const foreign = stored()
  expect(foreign).toMatchObject(draft)
  await showAgain(text('Anders', 'h3'))
  expect(current().model.notice.value).toBe('changed')
  expect(current().draft.offer.value).toEqual(foreign)
  current().reloadFromDisk()
  await tick()
  expect(current().draft.canRestore.value).toBe(true)
  current().draft.restore()
  await tick()
  expect(current().model.draft.value).toBe('ZWEI')
  expect(current().guard.canAutoSave()).toBe(true)
  expect(current().guard.snapshot()).not.toHaveProperty('discarded')
  current().detach()
  await tick()
  expect(stored()).toEqual(foreign)
})

async function askBeforeQuit() {
  const view = await setup()
  view.edits.follow()
  view.current().input('ZWEI')
  await tick()
  view.api.emit('app.leaveRequested', 17)
  await tick()
  return view
}

it('lehnt das Beenden ab, wenn der Nutzer gleich nach dem Klick auf „Verwerfen“ dasselbe tippt', async () => {
  const { current, stored, edits, api } = await askBeforeQuit()
  edits.asking!.resolve('discard')
  current().input('ZWEI')
  await tick()
  expect(api.app.answerLeave).toHaveBeenCalledExactlyOnceWith({ requestId: 17, allowed: false })
  expect(current().guard.canAutoSave()).toBe(true)
  current().detach()
  await tick()
  expect(stored()).toMatchObject({ text: 'ZWEI', baseText: 'x', baseHash: 'h1' })
})

it.each([
  { name: 'im selben Feld', park: false },
  { name: 'nach einem Tabwechsel', park: true }
])('widerruft beim Warten auf weitere Fenster das Verwerfen nach gleicher Eingabe $name', async ({ park }) => {
  const { current, stored, edits, api, showAgain } = await askBeforeQuit()
  edits.asking!.resolve('discard')
  await tick()
  const original = stored()
  if (park) {
    current().detach()
    await showAgain()
  }
  expect(api.app.answerLeave).toHaveBeenCalledExactlyOnceWith({
    requestId: 17,
    allowed: true,
    drafts: [{ path, revision: original!.revision }]
  })
  current().input('ZWEI')
  expect(api.app.answerLeave).toHaveBeenLastCalledWith({ requestId: 17, allowed: false })
  current().detach()
  await showAgain()
  expect(current().guard.canAutoSave()).toBe(true)
  expect(stored()).toMatchObject({ text: 'ZWEI', baseText: 'x', baseHash: 'h1' })
  current().detach()
})

it('behält beim abgebrochenen Beenden die nur zum Verwerfen vorgemerkte Sicherung', async () => {
  const { current, stored, edits, showAgain } = await setup()
  current().input('ZWEI')
  await tick()
  const drafts: DraftReference[] = []
  const leave = edits.confirmLeave('all', { drafts })
  await tick()
  edits.asking!.resolve('discard')
  expect(await leave).toBe(true)
  const original = stored()
  expect(drafts).toEqual([{ path, revision: original!.revision }])
  current().detach()
  await showAgain()
  await vi.advanceTimersByTimeAsync(250)
  expect(stored()).toEqual(original)
  current().detach()
})

it('verwirft auch im abgehängten Feld nur die alte Eingabe', async () => {
  const { current, stored, edits, showAgain } = await setup()
  current().input('ZWEI')
  await tick()
  const original = stored()
  current().detach()
  const leave = edits.confirmLeave()
  await tick()
  edits.asking!.resolve('discard')
  expect(await leave).toBe(true)
  await showAgain()
  expect(stored()).toBeNull()
  current().input('ZWEI')
  await vi.advanceTimersByTimeAsync(250)
  expect(stored()?.text).toBe('ZWEI')
  expect(stored()?.revision).not.toBe(original!.revision)
  current().detach()
})

it.each([
  { name: 'ersetzt die verworfene Revision', via: '„Wiederherstellen“', foreign: false, failed: false },
  { name: 'schützt eine gleichlautende fremde Revision', via: '„Wiederherstellen“', foreign: true, failed: false },
  { name: 'ersetzt die verworfene Revision', via: 'Tabwechsel', foreign: false, failed: false },
  { name: 'schützt eine gleichlautende fremde Revision', via: 'Tabwechsel', foreign: true, failed: false },
  { name: 'ersetzt die Revision nach Lesefehler', via: '„Wiederherstellen“', foreign: false, failed: true },
  { name: 'ersetzt die Revision nach Lesefehler', via: 'Tabwechsel', foreign: false, failed: true }
])('$name bei neuer Eingabe während des Nachlesens nach $via', async ({ via, foreign, failed }) => {
  const draft = { text: 'ZWEI', baseText: 'x', baseHash: 'h1' }
  const transfer = via === 'Tabwechsel'
  const initial = transfer ? null : { ...draft, revision: 'R' }
  const { current, stored, edits, api, showAgain } = await setup(undefined, initial)
  if (transfer) {
    current().input('ZWEI')
    await tick()
    current().detach()
    api.preview.writeMarkdownDraft.mockClear()
  }
  const original = stored()!
  expect(original).toMatchObject(draft)
  const reading = deferred<void>()
  api.answer(contract.preview.readMarkdownDraft, async () => {
    // Beim Tabwechsel kann auch eine bereits gelesene Antwort verspätet eintreffen.
    const snapshot = stored()
    await reading.promise
    if (failed) return { reason: 'unavailable' } as const
    return { draft: transfer ? snapshot : stored() }
  })
  if (transfer) await showAgain()
  else {
    expect(current().draft.offer.value).toEqual(original)
    current().draft.restore()
    await tick()
  }
  expect(current().model.draft.value).toBe('ZWEI')
  expect(current().draft.busy.value).toBe(true)
  const leave = edits.confirmLeave()
  await tick()
  edits.asking!.resolve('discard')
  expect(await leave).toBe(true)
  current().input('ZWEI')
  if (foreign) await api.preview.writeMarkdownDraft({ path, expected: original.revision, draft })
  const before = stored()
  reading.resolve()
  await vi.advanceTimersByTimeAsync(250)
  if (failed) {
    expect(current().draft.failure.value).toBe('unavailable')
    current().detach()
    api.answer(contract.preview.readMarkdownDraft, () => ({ draft: stored() }))
    await showAgain()
  }
  expect(stored()).toMatchObject(draft)
  expect(stored()?.revision).not.toBe(original.revision)
  if (foreign) {
    expect(stored()).toEqual(before)
    expect(current().draft.offer.value).toEqual(before)
  } else {
    expect(current().draft.offer.value).toBeUndefined()
    expect(api.preview.writeMarkdownDraft).toHaveBeenCalledExactlyOnceWith({ path, expected: original.revision, draft })
  }
  current().detach()
})

it('sichert den erneut getippten Text auch nach einer späten Löschbestätigung', async () => {
  const deleting = deferred<void>()
  const { current, stored, edits } = await setup(deleting.promise)
  current().input('ZWEI')
  await tick()
  const original = stored()
  const leave = edits.confirmLeave()
  await tick()
  edits.asking!.resolve('discard')
  expect(await leave).toBe(true)
  current().input('ZWEI')
  await vi.advanceTimersByTimeAsync(250)
  expect(stored()).toEqual(original)
  deleting.resolve()
  await tick()
  expect(stored()?.text).toBe('ZWEI')
  expect(stored()?.revision).not.toBe(original!.revision)
  current().detach()
})

it.each([
  { name: 'vor dem ersten Schreiben', beforeWrite: true, foreign: false },
  { name: 'vor der ersten Schreibantwort', beforeWrite: false, foreign: false },
  { name: 'mit fremder Revision vor der ersten Schreibantwort', beforeWrite: false, foreign: true }
])('prüft bei ausstehender Sicherung die erneute Eingabe $name', async ({ beforeWrite, foreign }) => {
  const draft = { text: 'ZWEI', baseText: 'x', baseHash: 'h1' }
  const release = deferred<void>()
  let oldRevision: string | null | undefined
  const { api, current, edits, pane, stored, tabs } = await setup(undefined, null, async (write) => {
    if (beforeWrite) await release.promise
    const response = write()
    if ('revision' in response) oldRevision = response.revision
    if (!beforeWrite) await release.promise
    return response
  })
  const field = current()
  field.input('ZWEI')
  await tick()
  expect(api.preview.writeMarkdownDraft).toHaveBeenCalledExactlyOnceWith({ path, expected: null, draft })
  expect(field.draft.busy.value).toBe(true)
  if (beforeWrite) expect(stored()).toBeNull()
  else expect(stored()).toMatchObject(draft)

  const leave = edits.confirmLeave()
  await tick()
  edits.asking!.resolve('discard')
  expect(await leave).toBe(true)
  expect(tabs.paneOfFile(path)).toBe(pane)
  expect(field.guard.canAutoSave()).toBe(false)
  field.input('ZWEI')
  await vi.advanceTimersByTimeAsync(250)
  expect(api.preview.writeMarkdownDraft).toHaveBeenCalledOnce()
  if (foreign) await api.preview.writeMarkdownDraft({ path, expected: oldRevision!, draft })
  const beforeRelease = stored()
  release.resolve()
  await tick()

  expect(oldRevision).toBeTypeOf('string')
  expect(stored()).toMatchObject(draft)
  expect(stored()?.revision).not.toBe(oldRevision)
  if (foreign) {
    expect(stored()).toEqual(beforeRelease)
    expect(field.draft.failure.value).toBe('changed')
  } else {
    expect(field.draft.failure.value).toBeUndefined()
  }
  field.detach()
})

it.each([
  { version: 'ZWEI', allowed: true },
  { version: 'DREI', allowed: false }
])('prüft beim späteren Speichern den Wortlaut im neu eingehängten Feld ($version)', async ({ version, allowed }) => {
  const { api, edits, current, pane, showAgain } = await setup()
  current().input('ZWEI')
  const declined = edits.confirmLeave('all', { goes: () => false })
  await tick()
  edits.asking!.resolve('discard')
  expect(await declined).toBe(false)
  expect(current().guard.canAutoSave()).toBe(false)

  api.answer(contract.preview.save, () => ({ ok: true, hash: 'h2' }) as const)
  const writing = deferred<void>()
  let dirty = true
  const save = vi.fn(async () => {
    await writing.promise
    dirty = false
    return true
  })
  edits.register('p2', {
    path: 'B.txt',
    name: 'B.txt',
    isDirty: () => dirty,
    canAutoSave: () => false,
    save,
    autoSave: save,
    snapshot: () => ({ draft: 'B', base: { text: '', hash: 'h1' } })
  })
  const retry = edits.confirmLeave()
  await tick()
  edits.asking!.resolve('save')
  await tick()
  expect(api.preview.save).toHaveBeenCalledExactlyOnceWith({ path, text: 'ZWEI', expectedHash: 'h1', overwrite: false })
  expect(save).toHaveBeenCalledOnce()
  expect(current().guard.isDirty()).toBe(false)
  current().detach()
  await showAgain(text('ZWEI', 'h2'))
  if (version !== 'ZWEI') api.emit('preview.update', { slot: pane, path, preview: text(version, 'h3') })
  expect(current().model.draft.value).toBe(version)
  expect(current().guard.isDirty()).toBe(false)
  writing.resolve()
  expect(await retry).toBe(allowed)
  current().detach()
})

it.each(['Rücknahme', 'Speichern', 'Neu laden'])(
  'widerruft nach „%s“ das Beenden erst bei einer neuen Eingabe im nachgeladenen Feld',
  async (action) => {
    const { api, edits, current, pane } = await setup()
    const update = (value: string, hash: string) =>
      api.emit('preview.update', { slot: pane, path, preview: text(value, hash) })
    edits.follow()
    current().input('ZWEI')
    await tick()
    if (action === 'Rücknahme') current().input('x')
    if (action === 'Speichern') {
      api.answer(contract.preview.save, () => ({ ok: true, hash: 'h2' }) as const)
      expect(await current().saveNow()).toBe(true)
    }
    if (action === 'Neu laden') {
      update('DREI', 'h3')
      current().reloadFromDisk()
    }
    expect(current().guard.isDirty()).toBe(false)
    api.emit('app.leaveRequested', 17)
    await tick()
    update('VIER', 'h4')
    expect(current().model.draft.value).toBe('VIER')
    expect(current().guard.isDirty()).toBe(false)
    expect(api.app.answerLeave).toHaveBeenCalledExactlyOnceWith({ requestId: 17, allowed: true })
    current().input('ZWEI')
    expect(api.app.answerLeave).toHaveBeenLastCalledWith({ requestId: 17, allowed: false })
    current().detach()
  }
)

it.each([
  { name: 'im selben Feld', park: false },
  { name: 'nach dem erneuten Einhängen', park: true }
])('schützt die Rücknahme während eines laufenden Schreibens beim Beenden $name', async ({ park }) => {
  const { api, edits, current, pane, showAgain, stored } = await setup()
  const writing = deferred<void>()
  api.answer(contract.preview.save, async () => {
    await writing.promise
    return { ok: true, hash: 'h2' } as const
  })
  edits.follow()
  api.emit('preview.update', { slot: pane, path, preview: text('ZWEI', 'h0') })
  current().input('EINS')
  const saving = current().saveNow()
  await tick()
  expect(api.preview.save).toHaveBeenCalledOnce()
  current().input('ZWEI')
  await tick()
  if (park) current().detach()
  api.emit('app.leaveRequested', 17)
  writing.resolve()
  expect(await saving).toBe(true)
  await tick()
  if (park) await showAgain(text('EINS', 'h2'))
  expect(current().guard.isDirty()).toBe(true)
  expect(current().model.base.value?.text).toBe('EINS')
  expect(current().model.draft.value).toBe('ZWEI')
  expect(stored()?.text).toBe('ZWEI')
  expect(api.app.answerLeave).not.toHaveBeenCalled()
  edits.asking!.resolve('discard')
  await tick()
  expect(api.app.answerLeave).toHaveBeenCalledWith(expect.objectContaining({ requestId: 17, allowed: true }))
  current().input('ZWEI')
  expect(api.app.answerLeave).toHaveBeenLastCalledWith({ requestId: 17, allowed: false })
  current().detach()
})
