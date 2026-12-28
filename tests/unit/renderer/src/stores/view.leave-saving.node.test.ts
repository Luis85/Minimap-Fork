/**
 * Weiterschreiben, solange gesichert wird (oberflaechen-architektur/23): Eine Antwort gilt dem Text, zu dem sie fiel, je
 * Datei für sich. Was von selbst sichert, wird noch einmal gesichert oder hält den Weg an, und Zurück und Schließen
 * nehmen nichts mit, wonach nicht gefragt wurde. Jeder Fall ohne eine Ansicht mit `leave`, also wie heute, und mit einer.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import { fakeApi } from '@tests/unit/api-module'
import type { FakeApi } from '@tests/unit/fake-api'
import { createEditorSession } from '@src/renderer/src/composables/use-editor-session'
import { single } from '@src/renderer/src/frame/layout'
import { useSettingsStore } from '@src/renderer/src/stores/settings'
import type { FileSaveResult } from '@src/shared/explorer'
import { settle, slowSave, typedFile } from '../frame/leave-probe.testutil'
import { file, leaveWindow, page } from './view.leave.testutil'

const HOW = ['ohne Ansicht mit `leave`', 'mit einer'] as const

let api: FakeApi
let w: ReturnType<typeof leaveWindow>
beforeEach(() => {
  api = fakeApi()
  api.app.checkingLeave.mockImplementation(() => undefined as never)
  api.app.answerLeave.mockImplementation(() => undefined as never)
  w = leaveWindow()
  const scope = effectScope()
  scope.run(() => w.editing.follow())
  return () => scope.stop()
})

const answers = () => api.app.answerLeave.mock.calls.map(([answer]) => answer)
const paths = () =>
  w.viewTabs.tabPanes.flatMap(({ content }) => (content?.kind === 'file' ? content.path : [])).toSorted()
const closeFront = () => w.viewTabs.closeTab(w.viewTabs.frontTab!.id)

/** Eine offene Datei, deren `save` auf den Test wartet; mit `quiet` sichert sie sich selbst. */
function slowFile(path: string, text: string, quiet = false) {
  const typed = typedFile(path, text)
  const waiting: ((ok: boolean) => void)[] = []
  const save = (): Promise<boolean> => {
    const written = typed.text
    return new Promise((resolve) =>
      waiting.push((ok) => {
        if (ok) typed.disk = written
        resolve(ok)
      })
    )
  }
  Object.assign(typed.guard, { save, autoSave: save, canAutoSave: () => quiet })
  return Object.assign(typed, {
    /** Beendet das älteste wartende Sichern. */
    done: async (ok = true) => (waiting.shift()?.(ok), settle())
  })
}

describe.each(HOW)('„Automatisch speichern“, %s', (how) => {
  beforeEach(() => {
    if (how === HOW[0]) w.offer()
    useSettingsStore().set('autoSave', true)
  })

  /** Der echte Editor, der auf den Test wartet, während er schreibt. */
  async function editor() {
    const disk = { text: 'alt' }
    const waiting: (() => void)[] = []
    const session = createEditorSession({
      path: 'a.ts',
      name: 'a.ts',
      autoSave: () => true,
      confirmOverwrite: async () => false,
      show: () => undefined,
      save: ({ text }) =>
        new Promise<FileSaveResult>((resolve) =>
          waiting.push(() => ((disk.text = text), resolve({ ok: true, hash: text } as FileSaveResult)))
        )
    })
    session.model.restore({ draft: 'alt', base: { text: 'alt', hash: 'h1' } })
    session.input('erster Satz')
    await w.view.navigate({ type: 'show', content: file('a.ts') })
    w.editing.register(w.view.panes[0]!.id, session.guard)
    return { session, disk, done: async () => (waiting.shift()?.(), settle()) }
  }

  it('wer während des Sicherns weitertippt, bekommt vor dem Schließen des Tabs auch das gesichert', async () => {
    const { session, disk, done } = await editor()
    const closing = closeFront()
    await settle()
    session.input('erster Satz, zweiter Satz')
    await done()
    expect(paths()).toEqual(['a.ts'])
    await done()
    expect(await closing).toBe(true)
    expect([disk.text, w.editing.asking]).toEqual(['erster Satz, zweiter Satz', undefined])
  })

  it('ebenso vor dem Schließen des Fensters', async () => {
    const { session, disk, done } = await editor()
    api.emit('app.leaveRequested', 1)
    await settle()
    session.input('erster Satz, zweiter Satz')
    await done()
    expect(answers()).toEqual([])
    await done()
    expect(answers()).toEqual([{ requestId: 1, allowed: true }])
    expect(disk.text).toBe('erster Satz, zweiter Satz')
  })

  it('auch wer zum schon gesicherten Text zurückkehrt, während ein neuerer sichert, bekommt ihn noch einmal gesichert', async () => {
    const { session, disk, done } = await editor()
    const closing = closeFront()
    await settle()
    session.input('erster Satz, zweiter Satz')
    await done()
    session.input('erster Satz')
    await done()
    expect([disk.text, paths()]).toEqual(['erster Satz, zweiter Satz', ['a.ts']])
    await done()
    expect(await closing).toBe(true)
    expect(disk.text).toBe('erster Satz')
  })

  /** Zwei Dateien, die sich selbst sichern: `a.md` ist schon gesichert, `c.md` sichert noch. */
  async function two(leave: () => unknown) {
    const [a, c] = [slowFile('a.md', 'eins', true), slowFile('c.md', 'zwei', true)]
    await w.view.navigate([
      { type: 'show', content: file('a.md') },
      { type: 'split', edge: 'right', content: file('c.md') }
    ])
    w.view.panes.forEach(({ id }, at) => w.editing.register(id, [a, c][at]!.guard))
    const left = leave()
    await settle()
    await a.done()
    a.text = 'eins und neu'
    return { a, c, left }
  }

  it('die schon gesicherte Datei wird noch einmal gesichert, wenn man in ihr weitertippt', async () => {
    const { a, c, left } = await two(closeFront)
    await c.done()
    expect(paths()).toEqual(['a.md', 'c.md'])
    await a.done()
    expect(await left).toBe(true)
    expect(a.disk).toBe('eins und neu')
  })

  it('beim Fenster auch dann, wenn die andere nicht gesichert werden konnte und verworfen wird', async () => {
    const { a, c } = await two(() => api.emit('app.leaveRequested', 1))
    await c.done(false)
    await w.answer('discard')
    await settle()
    expect(answers()).toEqual([])
    await a.done()
    expect(answers()).toEqual([{ requestId: 1, allowed: true, drafts: [{ path: 'c.md', revision: 'r1' }] }])
    expect(a.disk).toBe('eins und neu')
  })

  it('ebenso, was erst nach der Frage in der schon gesicherten Datei steht; scheitert es, bleibt das Fenster offen', async () => {
    const { a, c } = await two(() => api.emit('app.leaveRequested', 1))
    await c.done(false)
    await w.answer('save')
    await settle()
    await c.done()
    a.text = 'eins, neu und noch mehr'
    await a.done()
    expect([answers(), a.disk]).toEqual([[], 'eins und neu'])
    await a.done(false)
    expect(answers()).toEqual([{ requestId: 1, allowed: false }])
  })
})

describe.each(HOW)('Der Weg nach dem Sichern einer Datei, %s', (how) => {
  beforeEach(() => {
    if (how === HOW[0]) w.offer()
  })

  it('Zurück gilt dem Tab, in dem es gewünscht war: Der Entwurf im anderen Tab bleibt', async () => {
    w.followHistory()
    await w.view.navigate({ type: 'open-tab', content: file('d.md') })
    const d = typedFile('d.md', 'Entwurf')
    w.editing.register(w.view.panes[0]!.id, d.guard)
    const other = w.viewTabs.frontTab!.id
    await w.view.navigate({ type: 'open-tab', content: file('b.md') })
    await w.view.navigate({ type: 'replace', pane: w.view.panes[0]!.id, content: file('a.md') })
    const a = slowFile('a.md', 'eins')
    w.editing.register(w.view.panes[0]!.id, a.guard)
    const going = w.history.back()
    await w.answer('save')
    await settle()
    await w.viewTabs.showTab(other)
    await a.done()
    expect(await going).toBe(false)
    expect(paths()).toEqual(['a.md', 'd.md'])
  })

  /** Ein Workspace-Tab mit der geänderten `a.md`, der gerade schließt und sichert. */
  async function closing() {
    await w.view.navigate({ type: 'workspace-tab', layout: single('p1', file('a.md')) })
    const a = slowFile('a.md', 'eins')
    w.editing.register(w.view.panes[0]!.id, a.guard)
    const closed = closeFront()
    await w.answer('save')
    await settle()
    return { a, closed }
  }
  async function openBeside(text: string) {
    await w.view.navigate({ type: 'split', edge: 'right', content: file('c.md') })
    const c = typedFile('c.md', text)
    w.editing.register(w.viewTabs.paneOfFile('c.md')!, c.guard)
  }

  it('eine Datei, die währenddessen daneben aufging und geändert ist, geht nicht ungefragt mit', async () => {
    const { a, closed } = await closing()
    await openBeside('neu')
    await a.done()
    expect(await closed).toBe(false)
    expect(paths()).toEqual(['a.md', 'c.md'])
  })

  it('eine unveränderte schon: Der Tab schließt', async () => {
    const { a, closed } = await closing()
    await openBeside('')
    await a.done()
    expect(await closed).toBe(true)
    expect(paths()).toEqual([])
  })

  it('„Speichern“ gilt dem gesicherten Text: Wer danach zum alten zurückkehrt, hat wieder Ungespeichertes', async () => {
    const [first, second] = [slowFile('a.md', 'eins'), slowFile('b.md', 'zwei')]
    await w.view.navigate([
      { type: 'show', content: file('a.md') },
      { type: 'split', edge: 'right', content: file('b.md') }
    ])
    w.view.panes.forEach(({ id }, at) => w.editing.register(id, [first, second][at]!.guard))
    const closed = closeFront()
    await w.answer('save')
    await settle()
    second.text = 'zwei und mehr'
    await first.done()
    second.text = 'zwei'
    await second.done()
    expect(second.disk).toBe('zwei und mehr')
    expect(await closed).toBe(false)
  })

  it.each([
    ['save', true, false],
    ['save', false, true],
    ['discard', true, false],
    ['discard', false, true]
  ] as const)(
    'beim Wechsel des Workspace gilt „%s“ dem Text, zu dem gefragt wurde (weitergeschrieben: %s)',
    async (choice, goesOn, goes) => {
      useSettingsStore().set('autoSave', true)
      const [slow, typed] = [slowFile('a.md', 'eins', true), typedFile('b.md', 'zwei')]
      await w.view.navigate({ type: 'workspace-tab', layout: single('p1', file('a.md')) })
      await w.view.navigate({ type: 'split', edge: 'right', content: file('b.md') })
      w.view.panes.forEach(({ id }, at) => w.editing.register(id, [slow, typed][at]!.guard))
      const switching = w.view.switchWorkspace(single('neu', file('z.md')))
      await w.answer(choice)
      await settle()
      // Mit „Speichern“ sichert `b.md` nach `a.md`; getippt wird darum erst, wenn sie gesichert ist.
      const late = slowSave(() => undefined)
      if (choice === 'save') {
        const { autoSave } = typed.guard
        typed.guard.autoSave = async () => (await autoSave()) && late.decision.save()
        await slow.done()
      }
      if (goesOn) typed.text = 'zwei und neu'
      if (choice === 'save') late.done()
      else await slow.done()
      expect(await switching).toBe(goes)
      expect(typed.text).toBe(goesOn ? 'zwei und neu' : 'zwei')
      expect(typed.discarded).toEqual(choice === 'discard' && goes ? ['zwei'] : [])
      expect(paths()).toEqual(goes ? ['z.md'] : ['a.md', 'b.md'])
    }
  )

  it.each(['save', 'discard'])(
    'zieht die Datei in ein neues Feld um, gilt „%s“ im alten Tab nicht für ihren neuen Halter',
    async (choice) => {
      const path = 'Plan.md'
      await w.view.navigate({ type: 'open-tab', content: file(path) })
      const before = w.viewTabs.paneOfFile(path)!
      const old = typedFile(path, 'Entwurf')
      w.editing.register(before, old.guard)
      const closing = closeFront()
      await settle()
      expect(w.editing.asking).toBeDefined()
      await w.viewTabs.openWorkspaceTab('w1', single('p1', file(path)))
      const after = w.viewTabs.paneOfFile(path)!
      expect(after).toBeDefined()
      expect(after).not.toBe(before)
      expect(w.editing.park(before, old.guard, () => w.viewTabs.paneOfFile(path) !== undefined)).toBe(true)
      const next = typedFile(path, w.editing.takeParked(path)!.draft, old)
      w.editing.register(after, next.guard)
      await w.answer(choice)
      expect(await closing).toBe(false)
      expect(w.viewTabs.paneOfFile(path)).toBe(after)
      expect(next.guard.isDirty()).toBe(true)
      expect(next.text).toBe('Entwurf')
      expect([old.disk, old.discarded, next.discarded]).toEqual(['', [], []])
    }
  )

  it('zieht die Datei währenddessen in einen anderen Tab um, bleibt ihre Sicherung', async () => {
    await w.view.navigate({ type: 'workspace-tab', layout: single('p1', file('a.md')) })
    await w.view.navigate({ type: 'split', edge: 'right', content: file('b.md') })
    const [a, b] = [typedFile('a.md', 'eins'), typedFile('b.md', 'zwei')]
    const pane = w.viewTabs.paneOfFile('a.md')!
    w.editing.register(pane, a.guard)
    const slow = slowSave(() => undefined)
    w.editing.register(w.viewTabs.paneOfFile('b.md')!, b.guard)
    Object.assign(b.guard, { save: slow.decision.save })
    const closed = closeFront()
    await w.answer('save')
    await settle()
    await w.view.navigate({ type: 'move-to-tab', pane })
    slow.done()
    expect(await closed).toBe(false)
    expect(paths()).toEqual(['a.md', 'b.md'])
  })
})

describe.each(HOW)('Eine Seite vor dem Workspace, %s', (how) => {
  beforeEach(() => {
    if (how === HOW[0]) w.offer()
  })

  /** Vorn eine Seite mit altem Wächter, dahinter der Workspace mit der geänderten `a.md`. */
  async function switching(state: { draft: string | undefined }, keeps: boolean) {
    await w.view.navigate({ type: 'workspace-tab', layout: single('p1', file('a.md')) })
    const a = slowFile('a.md', 'eins')
    w.editing.register(w.view.panes[0]!.id, a.guard)
    await w.view.navigate(page('whiteboards'))
    const guard = vi.fn(async () => {
      if (!keeps) state.draft = undefined
      return true
    })
    w.guards.guardPage(
      () => (state.draft === undefined ? undefined : guard()),
      () => state.draft !== undefined && { state: state.draft }
    )
    const went = w.view.switchWorkspace(single('neu', file('z.md')))
    await w.answer('save')
    await settle()
    return { a, went, guard }
  }

  it('hat sie gesichert und bekommt beim Sichern der Datei eine neue Eingabe, bleibt alles stehen', async () => {
    const state = { draft: 'alt' as string | undefined }
    const { a, went } = await switching(state, false)
    state.draft = 'neu'
    await a.done()
    expect(await went).toBe(false)
    expect(w.view.page).toBe('whiteboards')
  })

  it('auch ein Entwurf, den sie nach „Verwerfen“ noch hält, gilt nur in seinem Stand', async () => {
    const state = { draft: 'alt' as string | undefined }
    const { a, went } = await switching(state, true)
    state.draft = 'alt und neu'
    await a.done()
    expect(await went).toBe(false)
  })

  it('ohne neue Eingabe wechselt der Workspace nach einer Frage an sie', async () => {
    const { a, went, guard } = await switching({ draft: 'alt' }, true)
    await a.done()
    expect(await went).toBe(true)
    expect(guard).toHaveBeenCalledOnce()
    expect(paths()).toEqual(['z.md'])
  })
})
