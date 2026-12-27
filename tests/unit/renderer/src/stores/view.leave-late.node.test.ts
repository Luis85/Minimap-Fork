/**
 * Zwischen Antwort und Wirkung (oberflaechen-architektur/23): Eine Antwort gilt nur dem Stand, zu dem gefragt wurde.
 * Kommt Ungespeichertes dazu oder verlässt der Weg den gefragten Inhalt nicht mehr, bleibt alles offen.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeApi } from '@tests/unit/api-module'
import { single } from '@src/renderer/src/frame/layout'
import { settle, slowSave, typedFile } from '../frame/leave-probe.testutil'
import { file, leaveWindow, page } from './view.leave.testutil'

fakeApi()

type Window = ReturnType<typeof leaveWindow>
let view: Window['view']
let viewTabs: Window['viewTabs']
let history: Window['history']
let editing: Window['editing']
let guards: Window['guards']
let a: Window['a']
let probe: Window['probe']
let offer: Window['offer']
let followHistory: Window['followHistory']
let answer: Window['answer']
let draftBehind: Window['draftBehind']
beforeEach(() => {
  ;({ view, viewTabs, history, editing, guards, a, probe, offer, followHistory, answer, draftBehind } = leaveWindow())
})

describe('Wer nach der Antwort weiterarbeitet', () => {
  /** Ein Tab mit der Datei `a.md` und `x.probe`, vorn das Archiv. */
  async function tabWith(text: string) {
    const typed = typedFile('a.md', text)
    await view.navigate([
      { type: 'show', content: file('a.md') },
      { type: 'split', edge: 'right', content: file('x.probe') }
    ])
    editing.register(view.panes[0]!.id, typed.guard)
    const tab = viewTabs.frontTab!.id
    await view.navigate(page('archive'))
    return { typed, tab, open: () => viewTabs.tabs.list.some(({ id }) => id === tab) }
  }

  it('eine Ansicht, die erst während der Frage zur Datei ungespeichert wird, geht nicht still mit', async () => {
    const { tab, open } = await tabWith('neu')
    const closing = viewTabs.closeTab(tab)
    await vi.waitFor(() => expect(editing.asking).toBeDefined())
    probe.write({ path: 'x.probe' })
    editing.asking!.resolve('save')
    expect(await closing).toBe(false)
    expect([open(), probe.has({ path: 'x.probe' })]).toEqual([true, true])
  })

  it('ebenso beim Wechsel des Workspace', async () => {
    const { tab } = await tabWith('neu')
    await viewTabs.showTab(tab)
    const switching = view.switchWorkspace(single('neu', file('b.md')))
    await vi.waitFor(() => expect(editing.asking).toBeDefined())
    probe.write({ path: 'x.probe' })
    editing.asking!.resolve('save')
    expect(await switching).toBe(false)
    expect(view.panes.map(({ content }) => content)).toEqual([file('a.md'), file('x.probe')])
  })

  it('auch während der Frage zu einer Seite: Dann ist die Ansicht dran', async () => {
    const { tab } = await tabWith('')
    await viewTabs.showTab(tab)
    let may = (_allowed: boolean): void => undefined
    guards.guardPage(
      () => new Promise((resolve) => (may = resolve)),
      () => false
    )
    probe.respond = async () => 'stay'
    const switching = view.switchWorkspace(single('neu', file('b.md')))
    probe.write({ path: 'x.probe' })
    may(true)
    expect(await switching).toBe(false)
    expect(probe.calls).toHaveLength(1)
  })

  it('beim Schließen wirken die Antworten, wenn niemand weiterarbeitet', async () => {
    const { typed, tab, open } = await tabWith('neu')
    const closing = viewTabs.closeTab(tab)
    await answer('save')
    expect(await closing).toBe(true)
    expect([open(), typed.disk]).toEqual([false, 'neu'])
  })

  it('„Verwerfen“ zu einer Datei gilt dem Text, zu dem gefragt wurde', async () => {
    const { typed, tab, open } = await tabWith('alt')
    probe.write({ path: 'x.probe' })
    const slow = slowSave(() => probe.discard({ path: 'x.probe' }).finish!())
    probe.respond = async () => [slow.decision]
    const closing = viewTabs.closeTab(tab)
    await answer('discard')
    await settle()
    typed.text = 'alt und neu getippt'
    slow.done()
    expect(await closing).toBe(false)
    expect([open(), typed.discarded]).toEqual([true, []])
  })

  it('auch ohne Ansicht aus dem Register, solange eine andere Datei gesichert wird', async () => {
    offer()
    const [first, second] = [typedFile('a.md', 'eins'), typedFile('b.md', 'zwei')]
    await view.navigate([
      { type: 'workspace-tab', layout: single('p1', file('a.md')) },
      { type: 'split', edge: 'right', content: file('b.md') }
    ])
    view.panes.forEach(({ id }, at) => editing.register(id, [first, second][at]!.guard))
    const slow = slowSave(() => (second.disk = second.text))
    second.guard.autoSave = slow.decision.save
    const switching = view.switchWorkspace(undefined)
    await answer('save')
    await settle()
    first.text = 'eins und mehr'
    slow.done()
    expect(await switching).toBe(false)
    expect(view.panes).toHaveLength(2)
  })

  it('eine Seite, die nach ihrer Antwort wieder etwas zu schützen hat, bleibt stehen', async () => {
    const behind = await draftBehind()
    const slow = slowSave(() => a.discard({}).finish!())
    a.respond = async () => [slow.decision]
    let dirty = false
    guards.guardPage(
      () => undefined,
      () => dirty
    )
    const going = view.navigate([{ type: 'close-tab', tab: behind }, page('whiteboards')])
    await settle()
    dirty = true
    slow.done()
    expect(await going).toBe(false)
    expect(view.page).toBe('archive')
  })
})

describe('Der Weg verlässt das Gefragte nicht mehr', () => {
  it('zieht der Inhalt während der Frage in einen anderen Tab um, bleibt sein Entwurf', async () => {
    await view.navigate({ type: 'workspace-tab', layout: single('p1', file('x.probe')) })
    probe.write({ path: 'x.probe' })
    const reply = probe.held()
    const closing = viewTabs.closeTab(viewTabs.frontTab!.id)
    await settle()
    await view.navigate({ type: 'move-to-tab', pane: view.panes[0]!.id })
    reply([probe.discard({ path: 'x.probe' })])
    expect(await closing).toBe(false)
    expect(probe.has({ path: 'x.probe' })).toBe(true)
  })

  it('ebenso eine Datei', async () => {
    await view.navigate([
      { type: 'show', content: file('a.md') },
      { type: 'split', edge: 'right', content: file('x.probe') }
    ])
    const typed = typedFile('a.md', 'neu')
    const pane = view.panes[0]!.id
    editing.register(pane, typed.guard)
    probe.write({ path: 'x.probe' })
    const slow = slowSave(() => probe.discard({ path: 'x.probe' }).finish!())
    probe.respond = async () => [slow.decision]
    const closing = viewTabs.closeTab(viewTabs.frontTab!.id)
    await answer('discard')
    await settle()
    await view.navigate({ type: 'move-to-tab', pane })
    slow.done()
    expect(await closing).toBe(false)
    expect(typed.discarded).toEqual([])
  })

  /** Ein Workspace-Tab mit `arbeit.md`; im losen Tab erst `b.md`, dann `x.probe` mit Entwurf. */
  async function backFromProbe() {
    followHistory()
    await view.navigate({ type: 'workspace-tab', layout: single('p1', file('arbeit.md')) })
    const workspace = viewTabs.frontTab!.id
    await view.navigate({ type: 'open-tab', content: file('b.md') })
    await view.navigate({ type: 'replace', pane: view.panes[0]!.id, content: file('x.probe') })
    probe.write({ path: 'x.probe' })
    return workspace
  }

  it('Zurück gilt dem Tab, in dem es gewünscht war: Nach einem Wechsel des Tabs bleiben Entwurf und Workspace', async () => {
    const workspace = await backFromProbe()
    const reply = probe.held()
    const going = history.back()
    await settle()
    expect(probe.calls).toHaveLength(1)
    await viewTabs.showTab(workspace)
    reply([probe.discard({ path: 'x.probe' })])
    expect(await going).toBe(false)
    expect(probe.has({ path: 'x.probe' })).toBe(true)
    expect(view.panes.map(({ content }) => content)).toEqual([file('arbeit.md')])
  })

  it('auch wenn Zurück erst auf eine andere Rückfrage wartet', async () => {
    const behind = await draftBehind()
    const workspace = await backFromProbe()
    const reply = a.held()
    const closing = viewTabs.closeTab(behind)
    const going = history.back()
    await settle()
    await viewTabs.showTab(workspace)
    reply([a.discard({})])
    expect([await closing, await going]).toEqual([true, false])
    expect(probe.calls).toEqual([])
    expect(view.panes.map(({ content }) => content)).toEqual([file('arbeit.md')])
  })

  it('ein Workspace gilt nur auf dem Stand, auf dem gefragt wurde', async () => {
    await view.navigate({ type: 'workspace-tab', layout: single('p1', file('x.probe')) })
    probe.write({ path: 'x.probe' })
    const reply = probe.held()
    const switching = view.switchWorkspace(single('neu', file('b.md')))
    await settle()
    await view.navigate({ type: 'split', edge: 'right', content: file('c.md') })
    reply([probe.discard({ path: 'x.probe' })])
    expect(await switching).toBe(false)
    expect(probe.has({ path: 'x.probe' })).toBe(true)
    expect(view.panes).toHaveLength(2)
  })

  it('ebenso die Antwort eines alten Seitenwächters', async () => {
    const behind = await draftBehind()
    const slow = slowSave(() => a.discard({}).finish!())
    a.respond = async () => [slow.decision]
    guards.guardPage(
      async () => true,
      () => true
    )
    const going = view.navigate([{ type: 'close-tab', tab: behind }, page('whiteboards')])
    await settle()
    await view.navigate({ type: 'open-tab', content: file('c.md') })
    slow.done()
    expect(await going).toBe(false)
    expect(view.activeFile).toBe('c.md')
  })
})
