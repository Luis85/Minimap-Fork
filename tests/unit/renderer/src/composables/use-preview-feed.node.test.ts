import { deferred } from '@tests/support/deferred'
import { describe, expect, it, vi } from 'vitest'
import { usePreviewFeed, type PreviewFeedServices } from '@src/renderer/src/composables/use-preview-feed'
import type { EditGuard } from '@src/renderer/src/explorer/edit-guard'
import { createParkedDrafts } from '@src/renderer/src/explorer/parked-drafts'
import type { FilePreview } from '@src/shared/explorer'
import type { PaneId } from '@src/shared/pane'

const pane = 'main' as PaneId
const text = (value: string, hash = value): FilePreview => ({ kind: 'text', text: value, truncated: false, hash })

function fakeEdits(fresh = new Set<string>()) {
  const guards = new Map<PaneId, EditGuard>()
  const parked = createParkedDrafts(guards)
  return {
    guards,
    savePreview: vi.fn(async () => ({ ok: true, hash: 'neu' })),
    askOverwrite: vi.fn(async () => false),
    autoSave: false,
    register: vi.fn((at: PaneId, guard: EditGuard) => void guards.set(at, guard)),
    unregister: vi.fn((at: PaneId, guard: EditGuard) => void (guards.get(at) === guard && guards.delete(at))),
    park: vi.fn(parked.park),
    takeParked: vi.fn(parked.take),
    adoptParked: vi.fn(parked.adopt),
    isNewFile: (path: string) => fresh.has(path),
    forgetNewFile: vi.fn((path: string) => fresh.delete(path))
  }
}

function setup(
  options: {
    markdown?: boolean
    canSave?: boolean
    held?: () => boolean
    edits?: ReturnType<typeof fakeEdits>
    fresh?: Set<string>
  } = {}
) {
  let listener: ((update: { slot: string; path: string; preview: FilePreview }) => void) | undefined
  let save: (() => void) | undefined
  const services = {
    edits: options.edits ?? fakeEdits(options.fresh),
    slots: { claim: vi.fn(), release: vi.fn(() => true) },
    preview: {
      show: vi.fn(),
      onUpdate: vi.fn((next: typeof listener) => {
        listener = next
        return () => (listener = undefined)
      })
    },
    followSave: vi.fn((next: () => void) => {
      save = next
      return () => (save = undefined)
    }),
    clearFailure: vi.fn()
  }
  const feed = usePreviewFeed(
    {
      path: 'Plan.md',
      pane,
      name: 'Plan',
      isMarkdown: options.markdown ?? true,
      area: () => undefined,
      focused: () => undefined,
      canSave: () => options.canSave ?? true,
      held: options.held ?? (() => false)
    },
    services as unknown as PreviewFeedServices
  )
  const send = (update: { slot: string; path: string; preview: FilePreview }) => listener?.(update)
  return { feed, services, send, save: () => save?.(), listening: () => !!listener }
}

describe('usePreviewFeed (die Datei einer Vorschau und ihr Stand)', () => {
  it('meldet sich an, bittet um die Datei und übernimmt nur Stände dieses Feldes', () => {
    const { feed, services, send } = setup()
    feed.start()
    expect(services.edits.register).toHaveBeenCalledWith(pane, feed.session.guard)
    expect(services.slots.claim).toHaveBeenCalledWith(pane, feed.session.guard)
    expect(services.preview.show).toHaveBeenCalledWith({ slot: pane, path: 'Plan.md' })
    send({ slot: 'other', path: 'Plan.md', preview: text('fremd') })
    expect(feed.preview.value).toBeUndefined()
    send({ slot: pane, path: 'Plan.md', preview: text('# Plan') })
    expect(feed.preview.value).toMatchObject({ text: '# Plan' })
    expect(services.clearFailure).toHaveBeenCalled()
  })

  it('die erste Fassung einer Markdown-Datei bleibt für den Vergleich', () => {
    const { feed, send } = setup()
    feed.start()
    send({ slot: pane, path: 'Plan.md', preview: text('eins', 'h1') })
    send({ slot: pane, path: 'Plan.md', preview: text('zwei', 'h2') })
    expect(feed.firstVersion.value).toEqual({ path: 'Plan.md', revision: 'h1', text: 'eins' })
    const code = setup({ markdown: false })
    code.feed.start()
    code.send({ slot: pane, path: 'Plan.md', preview: text('eins') })
    expect(code.feed.firstVersion.value).toBeUndefined()
  })

  it('Cmd+S speichert nur, wenn das Feld es darf', async () => {
    const allowed = setup()
    allowed.feed.start()
    allowed.send({ slot: pane, path: 'Plan.md', preview: text('eins') })
    allowed.feed.session.input('zwei')
    allowed.save()
    await vi.waitFor(() => expect(allowed.services.edits.savePreview).toHaveBeenCalled())
    const refused = setup({ canSave: false })
    refused.feed.start()
    refused.send({ slot: pane, path: 'Plan.md', preview: text('eins') })
    refused.feed.session.input('zwei')
    refused.save()
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(refused.services.edits.savePreview).not.toHaveBeenCalled()
  })

  it('beim Abbau meldet sie alles ab und gibt den Slot frei, außer ein neuer hat ihn schon', () => {
    const { feed, services, listening } = setup()
    feed.start()
    feed.stop()
    expect(listening()).toBe(false)
    expect(services.edits.unregister).toHaveBeenCalledWith(pane, feed.session.guard)
    expect(services.preview.show).toHaveBeenLastCalledWith({ slot: pane })
    const taken = setup()
    taken.services.slots.release.mockReturnValueOnce(false)
    taken.feed.start()
    taken.feed.stop()
    expect(taken.services.preview.show).toHaveBeenCalledTimes(1)
  })

  it('geht nur der Tab nach hinten, bleibt der Entwurf je Pfad; das Feld nimmt ihn beim Zurückkehren still auf', () => {
    let held = true
    const first = setup({ held: () => held })
    first.feed.start()
    first.send({ slot: pane, path: 'Plan.md', preview: text('eins', 'h1') })
    first.feed.session.input('eins!')
    first.feed.stop()
    const { edits } = first.services
    expect(edits.unregister).not.toHaveBeenCalled()
    expect(edits.guards.get(pane)?.isDirty()).toBe(true)
    const back = setup({ held: () => held, edits })
    back.feed.start()
    expect(back.feed.session.model.draft.value).toBe('eins!')
    back.send({ slot: pane, path: 'Plan.md', preview: text('eins', 'h1') })
    expect(back.feed.session.model.draft.value).toBe('eins!')
    expect(back.feed.session.model.dirty.value).toBe(true)
    expect(back.feed.session.model.notice.value).toBeUndefined()
    expect(edits.guards.get(pane)).toBe(back.feed.session.guard)
    held = false
    back.feed.stop()
    expect(edits.guards.has(pane)).toBe(false)
  })

  /** Ein geändertes Feld, dessen Datei ein Tab weiter hält. */
  function editedFirst() {
    const first = setup({ held: () => true })
    first.feed.start()
    first.send({ slot: pane, path: 'Plan.md', preview: text('eins', 'h1') })
    first.feed.session.input('eins!')
    return first
  }

  it('zieht das Feld in einen montierten Tab, baut Vue das neue vor dem Abbau des alten auf: Der Entwurf kommt mit', () => {
    const first = editedFirst()
    const { edits } = first.services
    const moved = setup({ held: () => true, edits })
    first.feed.stop()
    moved.feed.start()
    expect(moved.feed.session.model.draft.value).toBe('eins!')
    expect(edits.guards.get(pane)).toBe(moved.feed.session.guard)
    expect(edits.takeParked('Plan.md')).toBeUndefined()
  })

  it('hängt das alte Feld erst nach dem Einhängen des neuen ab, nimmt das neue den Entwurf auf; kein Eintrag bleibt', () => {
    const first = editedFirst()
    const { edits } = first.services
    const moved = setup({ held: () => true, edits })
    moved.feed.start()
    first.feed.stop()
    expect(moved.feed.session.model.draft.value).toBe('eins!')
    expect(moved.feed.session.model.dirty.value).toBe(true)
    expect(edits.guards.get(pane)).toBe(moved.feed.session.guard)
    expect(edits.takeParked('Plan.md')).toBeUndefined()
  })

  it('ein gehaltener Entwurf, dessen Tab geschlossen wurde, zählt nicht mehr und kommt nicht wieder', () => {
    let held = true
    const first = setup({ held: () => held })
    first.feed.start()
    first.send({ slot: pane, path: 'Plan.md', preview: text('eins', 'h1') })
    first.feed.session.input('eins!')
    first.feed.stop()
    held = false
    const again = setup({ edits: first.services.edits })
    again.feed.start()
    expect(first.services.edits.guards.get(pane)).toBe(again.feed.session.guard)
    expect(again.feed.session.model.dirty.value).toBe(false)
  })

  it('„Neu laden“ bittet den Hauptprozess erneut um die Datei', () => {
    const { feed, services } = setup()
    feed.reload()
    expect(services.preview.show).toHaveBeenCalledWith({ slot: pane, path: 'Plan.md' })
  })

  describe('neue Datei aus „Hinzufügen“ (native-agent-sessions/57)', () => {
    const missing: FilePreview = { kind: 'unavailable', reason: 'missing' }

    it('zeigt einen leeren Editor und schreibt erst beim Speichern, ohne eine Datei zu erwarten', async () => {
      const { feed, services, send, save } = setup({ fresh: new Set(['Plan.md']) })
      feed.start()
      send({ slot: pane, path: 'Plan.md', preview: missing })
      expect(feed.preview.value).toMatchObject({ kind: 'text', text: '' })
      expect(feed.session.model.editing.value).toBe(true)
      expect(feed.session.model.dirty.value).toBe(false)
      // Ein weiterer Stand „fehlt“ beim Tippen ist kein Hinweis.
      feed.session.input('# Neu')
      send({ slot: pane, path: 'Plan.md', preview: missing })
      expect(feed.session.model.notice.value).toBeUndefined()
      expect(services.edits.savePreview).not.toHaveBeenCalled()
      save()
      await vi.waitFor(() =>
        expect(services.edits.savePreview).toHaveBeenCalledWith({
          path: 'Plan.md',
          text: '# Neu',
          expectedHash: null,
          overwrite: false
        })
      )
      feed.stop()
      expect(services.edits.forgetNewFile).toHaveBeenCalledWith('Plan.md')
    })

    it('entsteht die Datei vorher, lädt der Editor sie wie jede Datei', () => {
      const { feed, send } = setup({ fresh: new Set(['Plan.md']) })
      feed.start()
      send({ slot: pane, path: 'Plan.md', preview: missing })
      send({ slot: pane, path: 'Plan.md', preview: text('# Von außen') })
      expect(feed.session.model.draft.value).toBe('# Von außen')
      expect(feed.session.model.base.value).toEqual({ text: '# Von außen', hash: '# Von außen' })
    })

    it('nach dem ersten Speichern ist sie nicht mehr neu: ein späteres Löschen zeigt „fehlt“', async () => {
      const fresh = new Set(['Plan.md'])
      const { feed, services, send, save } = setup({ fresh })
      feed.start()
      send({ slot: pane, path: 'Plan.md', preview: missing })
      feed.session.input('# Neu')
      save()
      await vi.waitFor(() => expect(feed.session.model.base.value).toEqual({ text: '# Neu', hash: 'neu' }))
      send({ slot: pane, path: 'Plan.md', preview: text('# Neu', 'neu') })
      expect(services.edits.forgetNewFile).toHaveBeenCalledWith('Plan.md')
      expect(fresh.has('Plan.md')).toBe(false)
      expect(feed.firstVersion.value).toEqual({ path: 'Plan.md', revision: 'neu', text: '# Neu' })
      send({ slot: pane, path: 'Plan.md', preview: missing })
      expect(feed.preview.value).toEqual(missing)
      expect(feed.session.model.editing.value).toBe(false)
    })

    it('Cmd+S auf der unberührten neuen Datei legt sie leer an', async () => {
      const { feed, services, send, save } = setup({ fresh: new Set(['Plan.md']) })
      feed.start()
      send({ slot: pane, path: 'Plan.md', preview: missing })
      save()
      await vi.waitFor(() =>
        expect(services.edits.savePreview).toHaveBeenCalledWith({
          path: 'Plan.md',
          text: '',
          expectedHash: null,
          overwrite: false
        })
      )
    })

    it('ohne „Hinzufügen“ bleibt eine fehlende Datei fehlend', () => {
      const { feed, send } = setup()
      feed.start()
      send({ slot: pane, path: 'Plan.md', preview: missing })
      expect(feed.preview.value).toEqual(missing)
      expect(feed.session.model.editing.value).toBe(false)
    })
  })
})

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
