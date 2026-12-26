/**
 * Ansichten aus dem Register mit `leave` im Hauptbereich (oberflaechen-architektur/23, Entscheidungen 103, 113, 121 und
 * 125): wann der Rahmen fragt, mit welchem Anlass, und wie sie neben den alten Wächtern der Bereiche stehen, die noch
 * nicht umgezogen sind.
 */
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { fakeApi } from '@tests/unit/api-module'
import { draftView, fileView, settle } from '../frame/leave-probe.testutil'
import type { EditGuard } from '@src/renderer/src/explorer/edit-guard'
import { single, type Content } from '@src/renderer/src/frame/layout'
import { tabStep } from '@src/renderer/src/frame/tab-history'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { useLeaveGuardsStore } from '@src/renderer/src/stores/leave-guards'
import { useNoticesStore } from '@src/renderer/src/stores/notices'
import { usePluginRegisterStore } from '@src/renderer/src/stores/plugin-register'
import { useViewHistoryStore } from '@src/renderer/src/stores/view-history'
import { useViewStore } from '@src/renderer/src/stores/view'
import { useViewTabsStore } from '@src/renderer/src/stores/view-tabs'

fakeApi()

const file = (path: string): Content => ({ kind: 'file', path })
const page = (kind: string) => ({ type: 'page' as const, kind: kind as never })

function dirty(path: string) {
  return {
    path,
    name: path,
    isDirty: () => true,
    canAutoSave: () => false,
    save: vi.fn(async () => true),
    autoSave: vi.fn(async () => false),
    snapshot: () => undefined,
    discardDraft: vi.fn()
  } satisfies EditGuard
}

let view: ReturnType<typeof useViewStore>
let viewTabs: ReturnType<typeof useViewTabsStore>
let history: ReturnType<typeof useViewHistoryStore>
let editing: ReturnType<typeof useEditingStore>
let guards: ReturnType<typeof useLeaveGuardsStore>
let log: string[]
let a: ReturnType<typeof draftView>
let b: ReturnType<typeof draftView>
let probe: ReturnType<typeof fileView>
let offer: (...views: (typeof a.view)[]) => void
beforeEach(() => {
  setActivePinia(createPinia())
  view = useViewStore()
  viewTabs = useViewTabsStore()
  history = useViewHistoryStore()
  editing = useEditingStore()
  guards = useLeaveGuardsStore()
  log = []
  a = draftView('probe.a', {}, log)
  b = draftView('probe.b', {}, log)
  probe = fileView('probe.files', '.probe', log)
  offer = (...views) =>
    usePluginRegisterStore().connectViews(() => [{ id: 'probe', slots: {} as never, capabilities: {}, views }])
  offer(a.view, b.view, probe.view)
})

async function answer(choice: 'save' | 'discard' | 'cancel'): Promise<void> {
  await vi.waitFor(() => expect(editing.asking).toBeDefined())
  editing.asking!.resolve(choice)
}

/** Ein Tab dahinter mit der Seite `probe.a` und Entwurf, vorn das Archiv. */
async function draftBehind(): Promise<number> {
  await view.navigate(page('probe.a'))
  const id = viewTabs.frontTab!.id
  await viewTabs.keepTab(id)
  a.write()
  await view.navigate(page('archive'))
  return id
}

describe('Wechsel des Tabs', () => {
  it('fragt eine Ansicht aus dem Register nie, auch nicht im Feld', async () => {
    const behind = await draftBehind()
    await view.navigate({ type: 'open-tab', content: file('x.probe') })
    probe.write({ path: 'x.probe' })
    expect(await viewTabs.showTab(behind)).toBe(true)
    expect(view.page).toBe('probe.a')
    await viewTabs.showWorkspace()
    expect([a.calls, probe.calls]).toEqual([[], []])
  })

  it('ein Bereich mit `guardPage` fragt dabei wie bisher; Abbrechen lässt Tab und Entwurf stehen', async () => {
    const behind = await draftBehind()
    const guard = vi.fn(async () => false)
    guards.guardPage(guard, () => true)
    expect(await viewTabs.showTab(behind)).toBe(false)
    expect(guard).toHaveBeenCalledOnce()
    expect(view.page).toBe('archive')
    expect(a.calls).toEqual([])
  })
})

describe('Schließen und Ersetzen', () => {
  it('das Schließen eines Tabs dahinter fragt für seinen Entwurf, den niemand zeichnet', async () => {
    const behind = await draftBehind()
    a.respond = async () => 'stay'
    expect(await viewTabs.closeTab(behind)).toBe(false)
    expect(a.calls).toEqual([{ contents: [{}], why: { kind: 'close' } }])
    expect([viewTabs.tabs.list.length, a.has()]).toEqual([2, true])

    a.respond = async (contents) => contents.map(a.discard)
    expect(await viewTabs.closeTab(behind)).toBe(true)
    expect([viewTabs.tabs.list.length, a.has()]).toEqual([1, false])
  })

  it('eine andere Seite im selben Tab fragt mit dem Ziel; danach steht sie da', async () => {
    await view.navigate(page('probe.a'))
    a.write()
    const going = view.navigate(page('probe.b'))
    expect(view.page).toBe('probe.a')
    expect(await going).toBe(true)
    expect(a.calls[0]!.why).toEqual({ kind: 'replace', next: { view: 'probe.b', params: {} } })
    expect(view.page).toBe('probe.b')
  })

  it('ohne Ungespeichertes wirkt der Wechsel sofort, noch vor dem Ende des Aufrufs', async () => {
    await view.navigate(page('probe.a'))
    const onCommit = vi.fn()
    void view.navigate(page('probe.b'), { onCommit })
    expect(onCommit).toHaveBeenCalledOnce()
    expect(a.calls).toEqual([])
  })

  it('zwei Ansichten: Verwerfen bei der ersten, Bleiben bei der zweiten, beide Entwürfe sind noch da', async () => {
    const behind = await draftBehind()
    await view.navigate({ type: 'open-tab', content: file('x.probe') })
    probe.write({ path: 'x.probe' })
    a.respond = async (contents) => contents.map(a.discard)
    probe.respond = async () => 'stay'
    const keep = viewTabs.tabs.list.find(({ view: shown }) => shown.kind === 'archive')!.id
    expect(await viewTabs.closeOtherTabs(keep)).toBe(false)
    expect([a.calls.length, probe.calls.length]).toEqual([1, 1])
    expect([a.has(), probe.has({ path: 'x.probe' }), log]).toEqual([true, true, []])
    expect(viewTabs.tabs.list.map(({ id }) => id)).toContain(behind)
  })

  it('Wege von selbst (`ask: false`) fragen nicht; `quiet` bleibt, wo gefragt werden müsste', async () => {
    await view.navigate(page('probe.a'))
    a.write()
    const refused = vi.fn()
    expect(await view.navigate(page('archive'), { quiet: { mayShow: () => true, refused } })).toBe(false)
    expect([view.page, refused.mock.calls.length]).toEqual(['probe.a', 1])
    expect(await view.navigate(page('archive'), { ask: false })).toBe(true)
    expect(a.calls).toEqual([])
  })

  it('stilles Sichern in `leave` gelingt ohne Frage; scheitert es, entscheidet die Frage mit „Verwerfen“', async () => {
    await view.navigate(page('probe.a'))
    a.write()
    let writes = true
    const asked = vi.fn(async () => 'discard' as 'discard' | 'cancel')
    a.respond = async (contents) => {
      if (writes) await a.save(contents[0]!).save!()
      if (!a.has()) return [{}]
      return (await asked()) === 'discard' ? contents.map(a.discard) : 'stay'
    }
    expect(await view.navigate(page('probe.b'))).toBe(true)
    expect(asked).not.toHaveBeenCalled()

    await view.navigate(page('probe.a'))
    a.write()
    writes = false
    asked.mockResolvedValueOnce('cancel')
    expect(await view.navigate(page('probe.b'))).toBe(false)
    expect(a.has()).toBe(true)
    expect(await view.navigate(page('probe.b'))).toBe(true)
    expect(asked).toHaveBeenCalledTimes(2)
  })

  it('wirft `leave`, bleibt das Feld offen, und eine Meldung nennt die Ansicht', async () => {
    const report = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    await view.navigate(page('probe.a'))
    a.write()
    a.respond = () => Promise.reject(new Error('kaputt'))
    expect(await view.navigate(page('archive'))).toBe(false)
    expect(view.page).toBe('probe.a')
    expect(useNoticesStore().ofKind('window')?.text).toContain('„a“ bleibt offen')
    report.mockRestore()
  })

  it('eine gelöschte Datei: Die Nachfrage nennt auch, was die Ansicht aus dem Register noch hält', async () => {
    await view.navigate({ type: 'show', content: file('x.probe') })
    const pane = view.panes[0]!.id
    expect(guards.hasGuardedUnsaved(pane)).toBe(false)
    probe.write({ path: 'x.probe' })
    expect(guards.hasGuardedUnsaved(pane)).toBe(true)
    expect(probe.calls).toEqual([])
  })
})

describe('Alte und neue Wächter zugleich', () => {
  /** Ein Workspace-Tab mit einer Datei und einem Inhalt aus dem Register, beide ungespeichert. */
  async function both() {
    await view.navigate([
      { type: 'show', content: file('a.md') },
      { type: 'split', edge: 'right', content: file('x.probe') }
    ])
    const [old, fresh] = view.panes.map(({ id }) => id)
    const guard = dirty('a.md')
    editing.register(old!, guard)
    probe.write({ path: 'x.probe' })
    const tab = viewTabs.frontTab!.id
    await view.navigate(page('archive'))
    return { guard, tab, fresh: fresh! }
  }

  it('fragen je genau einmal; Abbrechen der Datei lässt auch den anderen Entwurf stehen', async () => {
    const { guard, tab } = await both()
    probe.respond = async (contents) => contents.map(probe.discard)
    const closing = viewTabs.closeTab(tab)
    await answer('cancel')
    expect(await closing).toBe(false)
    expect(probe.calls).toHaveLength(1)
    expect(probe.has({ path: 'x.probe' })).toBe(true)
    expect(guard.discardDraft).not.toHaveBeenCalled()
  })

  it('bleibt die Ansicht, wird die Datei nicht mehr gefragt; sagen beide ja, wirken beide', async () => {
    const { guard, tab } = await both()
    probe.respond = async () => 'stay'
    expect(await viewTabs.closeTab(tab)).toBe(false)
    expect(editing.asking).toBeUndefined()

    probe.respond = async (contents) => contents.map(probe.discard)
    const closing = viewTabs.closeTab(tab)
    await answer('save')
    expect(await closing).toBe(true)
    expect(guard.save).toHaveBeenCalledOnce()
    expect(log).toEqual(['files:discard'])
  })

  it('ein Feld, dessen Ansicht `leave` hat, fragt nur sie, auch wenn die alten Wächter noch angemeldet sind', async () => {
    const { guard, tab, fresh } = await both()
    const old = vi.fn(async () => true)
    guards.registerLeaveGuard(fresh, old, () => true)
    const twice = dirty('x.probe')
    editing.register(fresh, twice)
    const closing = viewTabs.closeTab(tab)
    await vi.waitFor(() => expect(editing.asking).toBeDefined())
    expect(editing.asking!.message).not.toContain('x.probe')
    editing.asking!.resolve('discard')
    expect(await closing).toBe(true)
    expect([old.mock.calls.length, twice.save.mock.calls.length, probe.calls.length]).toEqual([0, 0, 1])
    expect(guard.discardDraft).toHaveBeenCalledOnce()
  })

  it('ein alter Seitenwächter und eine Ansicht dahinter: Sagt er Nein, bleibt ihr Entwurf', async () => {
    const behind = await draftBehind()
    a.respond = async (contents) => contents.map(a.discard)
    let may = false
    const guard = vi.fn(async () => may)
    guards.guardPage(guard, () => true)
    const steps = [{ type: 'close-tab' as const, tab: behind }, page('whiteboards')]
    expect(await view.navigate(steps)).toBe(false)
    expect([a.has(), guard.mock.calls.length]).toEqual([true, 1])
    may = true
    expect(await view.navigate(steps)).toBe(true)
    expect([a.has(), guard.mock.calls.length]).toEqual([false, 2])
  })
})

describe('Während die Rückfrage steht', () => {
  it('ein anderer Wechsel gilt sofort; danach rechnet der erste auf dem neuen Stand', async () => {
    const behind = await draftBehind()
    const reply = a.held()
    const closing = viewTabs.closeTab(behind)
    await settle()
    expect(await view.navigate(page('projectMap'))).toBe(true)
    reply([a.discard({})])
    expect(await closing).toBe(true)
    expect(viewTabs.tabs.list).toHaveLength(1)
    expect(view.page).toBe('projectMap')
  })

  it('verlässt der Weg inzwischen etwas Ungefragtes, bleibt alles offen', async () => {
    const behind = await draftBehind()
    await view.navigate({ type: 'open-tab', content: file('x.probe') })
    const keep = viewTabs.tabs.list.find(({ view: shown }) => shown.kind === 'archive')!.id
    const reply = a.held()
    const closing = viewTabs.closeOtherTabs(keep)
    await settle()
    probe.write({ path: 'x.probe' })
    reply([a.discard({})])
    expect(await closing).toBe(false)
    expect([a.has(), probe.calls.length]).toEqual([true, 0])
    expect(viewTabs.tabs.list.map(({ id }) => id)).toContain(behind)
  })

  it('auch eine Datei, die erst jetzt geändert ist, geht nicht ungefragt mit', async () => {
    await view.navigate([
      { type: 'show', content: file('a.md') },
      { type: 'split', edge: 'right', content: file('x.probe') }
    ])
    const pane = view.panes[0]!.id
    const tab = viewTabs.frontTab!.id
    probe.write({ path: 'x.probe' })
    await view.navigate(page('archive'))
    let writing = (): void => undefined
    probe.respond = async () => [
      {
        save: () =>
          new Promise((resolve) => (writing = () => (probe.discard({ path: 'x.probe' }).finish!(), resolve(true))))
      }
    ]
    const closing = viewTabs.closeTab(tab)
    await settle()
    editing.register(pane, dirty('a.md'))
    writing()
    expect(await closing).toBe(false)
    expect(viewTabs.tabs.list.map(({ id }) => id)).toContain(tab)
  })

  it('nimmt die Ansicht ihre Zustimmung zurück, bleibt alles offen', async () => {
    await view.navigate([
      { type: 'show', content: file('a.md') },
      { type: 'split', edge: 'right', content: file('x.probe') }
    ])
    editing.register(view.panes[0]!.id, dirty('a.md'))
    probe.write({ path: 'x.probe' })
    const tab = viewTabs.frontTab!.id
    await view.navigate(page('archive'))
    probe.respond = async (contents) => contents.map(probe.discard)
    const closing = viewTabs.closeTab(tab)
    await vi.waitFor(() => expect(editing.asking).toBeDefined())
    probe.hold().revoke()
    editing.asking!.resolve('discard')
    expect(await closing).toBe(false)
    expect(probe.has({ path: 'x.probe' })).toBe(true)
  })

  it('zweimal Schließen ergibt eine Frage: Der zweite Weg wartet, und danach ist nichts mehr zu fragen', async () => {
    const behind = await draftBehind()
    const reply = a.held()
    const first = viewTabs.closeTab(behind)
    const second = viewTabs.closeTab(behind)
    await settle()
    expect(a.calls).toHaveLength(1)
    reply([a.discard({})])
    expect([await first, await second]).toEqual([true, true])
    expect(a.calls).toHaveLength(1)
    expect(viewTabs.tabs.list).toHaveLength(1)
  })

  it('gilt der Wunsch dahinter nicht mehr, wechselt nichts', async () => {
    await view.navigate(page('probe.a'))
    a.write()
    let valid = true
    const reply = a.held()
    const going = view.navigate(page('archive'), { valid: () => valid })
    await settle()
    valid = false
    reply([a.discard({})])
    expect(await going).toBe(false)
    expect([view.page, a.has()]).toEqual(['probe.a', true])
  })
})

describe('Ein anderer Workspace', () => {
  async function workspace() {
    await view.navigate({ type: 'workspace-tab', layout: single('p1', file('x.probe')) })
    probe.write({ path: 'x.probe' })
  }

  it('fragt mit eigenem Anlass; Bleiben lässt Anordnung und Entwurf stehen', async () => {
    await workspace()
    const onCommit = vi.fn()
    const target = single('neu', file('b.md'))
    probe.respond = async () => 'stay'
    expect(await view.switchWorkspace(target, { onCommit })).toBe(false)
    expect(probe.calls).toEqual([{ contents: [{ path: 'x.probe' }], why: { kind: 'workspace' } }])
    expect(onCommit).not.toHaveBeenCalled()
    expect(view.panes.map(({ content }) => content)).toEqual([file('x.probe')])

    // Die alten Wächter dieses Felds schweigen auch hier.
    const old = vi.fn(async () => undefined)
    guards.registerLeaveGuard(
      view.panes[0]!.id,
      async () => false,
      () => true,
      old
    )
    probe.respond = async (contents) => contents.map(probe.discard)
    expect(await view.switchWorkspace(target, { onCommit })).toBe(true)
    expect(old).not.toHaveBeenCalled()
    expect(onCommit).toHaveBeenCalledOnce()
    expect(view.panes.map(({ content }) => content)).toEqual([file('b.md')])
  })

  /** Verbindet den Verlauf mit dem Hauptbereich, wie `use-view-history.ts` in der Umgebung. */
  function followHistory(): void {
    const unattach = history.attach({
      resolves: () => true,
      current: () => view.view,
      show: (entry) => view.navigate({ type: 'restore', view: entry })
    })
    onTestFinished(unattach)
    onTestFinished(
      view.onNavigated(({ tabs, workspace: switched }) => {
        const step = tabStep(tabs.before, tabs.after, switched === true)
        if (step) history.follow(step)
      })
    )
  }

  it('auch über Zurück', async () => {
    followHistory()
    await workspace()
    probe.respond = async (contents) => contents.map(probe.discard)
    await view.switchWorkspace(single('neu', file('y.probe')))
    probe.write({ path: 'y.probe' })
    probe.calls.length = 0
    probe.respond = async () => 'stay'
    expect(await history.back()).toBe(false)
    expect(probe.calls).toEqual([{ contents: [{ path: 'y.probe' }], why: { kind: 'workspace' } }])
    expect(view.panes.map(({ content }) => content)).toEqual([file('y.probe')])
    probe.respond = async (contents) => contents.map(probe.save)
    expect(await history.back()).toBe(true)
    expect(view.panes.map(({ content }) => content)).toEqual([file('x.probe')])
  })

  it.each([
    ['Speichern', [1, 0], 'x.md'],
    ['Verwerfen', [0, 1], 'x.md'],
    ['Abbrechen', [0, 0], 'y.canvas']
  ])('Zurück mit ungespeicherter Canvas fragt wie bisher: %s', async (choice, effects, shown) => {
    followHistory()
    await view.navigate({ type: 'workspace-tab', layout: single('p1', file('x.md')) })
    await view.switchWorkspace(single('neu', file('y.canvas')))
    const save = vi.fn(async () => true)
    const finish = vi.fn()
    const decision = { Speichern: { save }, Verwerfen: { finish } }[choice]
    const prepare = vi.fn(async () => decision)
    guards.registerLeaveGuard(
      view.panes[0]!.id,
      async () => true,
      () => true,
      prepare
    )
    await history.back()
    expect(prepare).toHaveBeenCalledOnce()
    expect([save.mock.calls.length, finish.mock.calls.length]).toEqual(effects)
    expect(view.panes.map(({ content }) => content)).toEqual([file(shown)])
  })
})
