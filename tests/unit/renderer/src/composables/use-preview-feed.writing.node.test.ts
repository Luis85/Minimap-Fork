import { AUTO_SAVE_DELAY_MS } from '@src/renderer/src/preview/auto-saver'
import { deferred } from '@tests/support/deferred'
import { expect, it, vi } from 'vitest'
import { fakeEdits, pane, setup, text } from './use-preview-feed.testutil'

it.each([
  { disk: 'x', other: false, late: false },
  { disk: 'EINS', other: false, late: false },
  { disk: 'x', other: true, late: false },
  { disk: 'EINS', other: true, late: false },
  { disk: 'EINS', other: true, late: true }
])(
  'prüft nach der Schreibantwort die Datei ($disk), fremdes EINS: $other, späte Rücknahme: $late',
  async ({ disk, other, late }) => {
    const { feed, services, send } = setup()
    const write = deferred<{ ok: boolean; hash: string }>()
    services.edits.savePreview.mockReturnValueOnce(write.promise)
    feed.start()
    const receive = (value: string) => send({ slot: pane, path: 'Plan.md', preview: text(value) })
    receive('x')
    feed.session.input('EINS')
    const saved = feed.session.saveNow()
    await Promise.resolve()
    if (!late) feed.session.input('x')
    if (other) receive('EINS')
    receive('x')
    if (late) feed.session.input('x')
    expect(services.preview.show).toHaveBeenCalledOnce()
    // Dasselbe Ereignis kann von vor dem Ersetzen oder von einer späteren fremden Änderung stammen.
    services.preview.show.mockImplementationOnce(() => receive(disk))
    write.resolve({ ok: true, hash: 'EINS' })
    expect(await saved).toBe(true)
    expect(services.preview.show).toHaveBeenCalledTimes(2)
    expect(feed.session.model.base.value?.text).toBe(disk)
    expect(feed.session.model.draft.value).toBe('x')
    expect(feed.session.model.dirty.value).toBe(disk !== 'x')
    feed.stop()
  }
)

it.each([
  { changes: 1, last: 'x' },
  { changes: 2, last: 'x' },
  { changes: 1, last: 'DREI' }
])('bezieht die Rücknahme auf den letzten Schreibauftrag ($last), Feldwechsel: $changes', async ({ changes, last }) => {
  const edits = fakeEdits()
  const first = deferred<{ ok: boolean; hash: string }>()
  const second = deferred<{ ok: boolean; hash: string }>()
  edits.savePreview.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
  const open = () => {
    const view = setup({ edits, held: () => true })
    view.feed.start()
    view.send({ slot: pane, path: 'Plan.md', preview: text('x') })
    return view
  }
  let view = open()
  view.feed.session.input('EINS')
  const saving = view.feed.session.saveNow()
  await Promise.resolve()
  view.feed.session.input(last)
  const queued = view.feed.session.saveNow()
  for (let change = 0; change < changes; change++) {
    view.feed.stop()
    view = open()
  }

  first.resolve({ ok: true, hash: 'EINS' })
  await saving
  await vi.waitFor(() => expect(edits.savePreview).toHaveBeenCalledTimes(2))
  view.send({ slot: pane, path: 'Plan.md', preview: text('EINS') })
  view.feed.session.input('EINS')
  expect(view.feed.session.model.dirty.value).toBe(true)
  second.resolve({ ok: true, hash: last })
  await queued
  const { model } = view.feed.session
  await vi.waitFor(() => expect(model.saving.value).toBe(false))
  view.send({ slot: pane, path: 'Plan.md', preview: text(last) })
  expect(model.draft.value).toBe('EINS')
  expect(model.dirty.value).toBe(true)
  expect(model.base.value?.text).toBe(last)
  expect(edits.savePreview).toHaveBeenCalledTimes(2)
  view.feed.stop()
})

it.each(['DREI', 'x'])('zeigt nach zwei Aufträgen und dem Feldwechsel den bestätigten Text %s', async (last) => {
  const edits = fakeEdits()
  const first = deferred<{ ok: boolean; hash: string }>()
  const second = deferred<{ ok: boolean; hash: string }>()
  edits.savePreview.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
  const before = setup({ edits, held: () => true })
  before.feed.start()
  before.send({ slot: pane, path: 'Plan.md', preview: text('x') })
  before.feed.session.input('EINS')
  const saving = before.feed.session.saveNow()
  await Promise.resolve()
  before.feed.session.input(last)
  const queued = before.feed.session.saveNow()
  before.feed.stop()
  const { feed, send, services } = setup({ edits })
  feed.start()
  const receive = (value: string) => send({ slot: pane, path: 'Plan.md', preview: text(value) })
  receive('x')
  first.resolve({ ok: true, hash: 'EINS' })
  expect(await saving).toBe(true)
  await vi.waitFor(() => expect(edits.savePreview).toHaveBeenCalledTimes(2))
  receive('EINS')
  second.resolve({ ok: true, hash: last })
  expect(await queued).toBe(true)
  const { model } = feed.session
  await vi.waitFor(() => expect(model.saving.value).toBe(false))
  expect(model.draft.value).toBe(last)
  expect(model.base.value).toEqual({ text: last, hash: last })
  expect(services.preview.show).toHaveBeenCalledTimes(2)
  receive(last)
  expect(model.draft.value).toBe(last)
  expect(model.dirty.value).toBe(false)
  expect(model.notice.value).toBeUndefined()
  feed.stop()
})

it.each(['x', 'EINS'])(
  'prüft eine fremde Rückkehr zum alten Text vor der Schreibantwort durch Nachlesen (%s)',
  async (disk) => {
    const { feed, services, send } = setup()
    const write = deferred<{ ok: boolean; hash: string }>()
    services.edits.savePreview.mockReturnValueOnce(write.promise)
    feed.start()
    const receive = (value: string, hash: string) => send({ slot: pane, path: 'Plan.md', preview: text(value, hash) })
    receive('x', 'h1')
    feed.session.input('EINS')
    const saved = feed.session.saveNow()
    await Promise.resolve()
    receive('EINS', 'h2')
    receive('x', 'h1')
    write.resolve({ ok: true, hash: 'h2' })
    expect(await saved).toBe(true)
    const { model } = feed.session
    expect(model.draft.value).toBe('EINS')
    expect(model.base.value).toEqual({ text: 'EINS', hash: 'h2' })
    expect(services.preview.show).toHaveBeenCalledTimes(2)
    const hash = disk === 'x' ? 'h1' : 'h2'
    receive(disk, hash)
    expect(model.draft.value).toBe(disk)
    expect(model.base.value).toEqual({ text: disk, hash })
    expect(model.dirty.value).toBe(false)
    expect(model.notice.value).toBeUndefined()
    feed.stop()
  }
)

it.each(['FREMD', 'x'])(
  'bestätigt eine Eingabe während des Nachlesens erst mit einer frischen Antwort (%s)',
  async (disk) => {
    const { feed, services, send } = setup()
    const write = deferred<{ ok: boolean; hash: string }>()
    services.edits.savePreview.mockReturnValueOnce(write.promise)
    feed.start()
    const receive = (value: string) => send({ slot: pane, path: 'Plan.md', preview: text(value) })
    receive('x')
    feed.session.input('EINS')
    const saved = feed.session.saveNow()
    await Promise.resolve()
    receive('x')
    write.resolve({ ok: true, hash: 'EINS' })
    expect(await saved).toBe(true)
    expect(services.preview.show).toHaveBeenCalledTimes(2)
    // Die Datei war beim Nachlesen x. Erst danach hat der Nutzer im Editor x eingegeben.
    feed.session.input('x')
    receive('x')
    const { model } = feed.session
    expect(model.dirty.value).toBe(true)
    expect(services.preview.show).toHaveBeenCalledTimes(3)
    receive(disk)
    expect(model.draft.value).toBe('x')
    expect(model.dirty.value).toBe(disk !== 'x')
    expect(model.notice.value).toBe(disk === 'x' ? undefined : 'changed')
    expect(services.preview.show).toHaveBeenCalledTimes(3)
    feed.stop()
  }
)

it.each(['nochmals sichern', 'Text ändern und zurücknehmen'])(
  'belegt auch bei weiterer Arbeit nach Beginn der Lesung nur die neueste Eingabe (%s)',
  async (step) => {
    const { feed, services, send } = setup()
    const first = deferred<{ ok: boolean; hash: string }>()
    const second = deferred<void>()
    services.edits.savePreview.mockReturnValueOnce(first.promise).mockImplementationOnce(async () => {
      await second.promise
      throw new Error('Gescheitert')
    })
    feed.start()
    const receive = (value: string) => send({ slot: pane, path: 'Plan.md', preview: text(value) })
    receive('x')
    feed.session.input('EINS')
    const saving = feed.session.saveNow()
    await Promise.resolve()
    const again = step === 'nochmals sichern'
    if (!again) feed.session.input('x')
    receive('x')
    first.resolve({ ok: true, hash: 'EINS' })
    expect(await saving).toBe(true)
    expect(services.preview.show).toHaveBeenCalledTimes(2)
    if (!again) feed.session.input('y')
    feed.session.input('x')
    if (again) {
      const queued = feed.session.saveNow()
      await Promise.resolve()
      expect(services.edits.savePreview).toHaveBeenCalledTimes(2)
      receive('x')
      second.resolve()
      expect(await queued).toBe(false)
    } else receive('x')
    receive('FREMD')
    const { model } = feed.session
    expect(model.draft.value).toBe('x')
    expect(model.dirty.value).toBe(true)
    expect(model.notice.value).toBe('changed')
    if (again) expect(model.failure.value).toBe('Gescheitert')
    feed.stop()
  }
)

it('holt eine Meldung des alten Felds nach, wenn auf die erste Lesung des neuen Felds noch keine Antwort kam', async () => {
  const edits = fakeEdits()
  const write = deferred<{ ok: boolean; hash: string }>()
  edits.savePreview.mockReturnValueOnce(write.promise)
  const before = setup({ edits, held: () => true })
  before.feed.start()
  before.send({ slot: pane, path: 'Plan.md', preview: text('x') })
  before.feed.session.input('EINS')
  const saving = before.feed.session.saveNow()
  await Promise.resolve()
  before.feed.session.input('DREI')
  const foreign = text('FREMD')
  before.send({ slot: pane, path: 'Plan.md', preview: foreign })
  before.feed.stop()
  const { feed, send, services } = setup({ edits })
  feed.start()
  write.resolve({ ok: true, hash: 'EINS' })
  expect(await saving).toBe(true)
  const { model } = feed.session
  await vi.waitFor(() => expect(model.saving.value).toBe(false))
  expect(model.latest.value).toBe(foreign)
  expect(services.preview.show).toHaveBeenCalledTimes(2)
  send({ slot: pane, path: 'Plan.md', preview: text('EINS') })
  expect(model.draft.value).toBe('DREI')
  expect(model.dirty.value).toBe(true)
  expect(model.notice.value).toBeUndefined()
  feed.stop()
})

it.each(['DREI', 'FREMD', 'abgeschaltet'])(
  'prüft nach einer Lesesperre erneut die automatische Sicherung (%s)',
  async (step) => {
    vi.useFakeTimers()
    const { feed, services, send } = setup()
    const { edits } = services
    edits.autoSave = true
    const write = deferred<{ ok: boolean; hash: string }>()
    edits.savePreview.mockReturnValueOnce(write.promise)
    const receive = (value: string) => send({ slot: pane, path: 'Plan.md', preview: text(value) })
    feed.start()
    try {
      receive('EINS')
      feed.session.input('DREI')
      const saving = feed.session.saveNow()
      await Promise.resolve()
      feed.session.input('x')
      receive('EINS')
      write.resolve({ ok: true, hash: 'DREI' })
      expect(await saving).toBe(true)
      expect(services.preview.show).toHaveBeenCalledTimes(2)
      await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS + 1)
      expect(edits.savePreview).toHaveBeenCalledOnce()
      send({ slot: pane, path: 'Plan.md', preview: { kind: 'unavailable', reason: 'unreadable' } })
      expect(feed.session.model.notice.value).toBe('unreadable')
      if (step === 'abgeschaltet') edits.autoSave = false
      receive(step === 'FREMD' ? 'FREMD' : 'DREI')
      await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS + 1)
      expect(edits.savePreview).toHaveBeenCalledTimes(step === 'DREI' ? 2 : 1)
      if (step === 'DREI')
        expect(edits.savePreview).toHaveBeenLastCalledWith({
          path: 'Plan.md',
          text: 'x',
          expectedHash: 'DREI',
          overwrite: false
        })
      expect(feed.session.model.draft.value).toBe('x')
      expect(feed.session.guard.isDirty()).toBe(step !== 'DREI')
    } finally {
      feed.stop()
      vi.useRealTimers()
    }
  }
)
