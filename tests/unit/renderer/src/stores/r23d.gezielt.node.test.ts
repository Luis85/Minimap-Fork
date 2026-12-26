import { beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, ref, shallowRef } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { fakeApi } from '@tests/unit/api-module'
import { useCanvasLeave } from '@src/renderer/src/composables/use-canvas-leave'
import { createEditorSession } from '@src/renderer/src/composables/use-editor-session'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { useSettingsStore } from '@src/renderer/src/stores/settings'
import { useLeaveGuardsStore } from '@src/renderer/src/stores/leave-guards'
import { useViewStore } from '@src/renderer/src/stores/view'
import { useViewTabsStore } from '@src/renderer/src/stores/view-tabs'
const file = (path: string) => ({ kind: 'file' as const, path })
const settle = async () => { for (let i = 0; i < 80; i++) await Promise.resolve() }
const writers = new Map<string, (r: any) => Promise<any>>()
let api: any, view: any, tabs: any, editing: any, guards: any, scope: any
beforeEach(() => { vi.useFakeTimers(); vi.stubGlobal('window', new EventTarget()); api = fakeApi(); api.app.checkingLeave.mockImplementation(() => undefined); api.app.answerLeave.mockImplementation(() => undefined); setActivePinia(createPinia())
  view = useViewStore(); tabs = useViewTabsStore(); editing = useEditingStore(); guards = useLeaveGuardsStore(); scope = effectScope(); scope.run(() => editing.follow()); return () => { scope.stop(); vi.useRealTimers() } })

describe('Canvas, die sich nicht schreiben lässt', () => {
  it.each(['Tab', 'Fenster'])('baut sich während ihres Sicherns neu auf (%s), dann „Verwerfen“', async (how) => {
    await view.navigate({ type: 'open-tab', content: file('x.ts') }); const other = tabs.frontTab.id
    await view.navigate({ type: 'open-tab', content: file('p.canvas') }); const id = tabs.frontTab.id, pane = tabs.paneOfFile('p.canvas')
    const [doc, dirty] = [shallowRef<object>({ n: 1 }), ref(true)]
    const canvas = { doc, dirty, receive: vi.fn(), flush: async () => false }
    const mount = () => { const own = effectScope(); const edit = { editing: ref(), draft: ref(''), end: () => undefined, hasUnsaved: () => false }
      const l = own.run(() => useCanvasLeave({ path: 'p.canvas', usable: () => true, canvas, edit, release: vi.fn() } as never))!
      guards.registerLeaveGuard(pane, l.confirmLeave, l.hasUnsaved, l.prepareLeave)
      return () => { guards.unregisterLeaveGuard(pane, l.confirmLeave); l.close(); own.stop() } }
    const off = mount()
    let done: unknown = 'läuft'
    if (how === 'Tab') void tabs.closeTab(id).then((r: boolean) => (done = r)); else { api.emit('app.leaveRequested', 1) }
    await settle(); await vi.advanceTimersByTimeAsync(100)
    await view.navigate({ type: 'front-tab', tab: other }); off(); await settle(); await view.navigate({ type: 'front-tab', tab: id }); mount()
    await vi.advanceTimersByTimeAsync(2000)
    const asked = !!editing.asking; editing.asking?.resolve('discard'); await settle(); await vi.advanceTimersByTimeAsync(2000)
    if (how === 'Fenster') done = api.app.answerLeave.mock.calls.at(-1)?.[0].allowed
    console.log('ERGEBNIS Canvas', how, 'gefragt', asked, '-> geht', done, 'fragt wieder', !!editing.asking)
  })
})

function editor(path: string) {
  const disk = { text: 'alt' }; const waiting: (() => void)[] = []; const state = { hold: false }
  const session = createEditorSession({ path, name: path, autoSave: () => useSettingsStore().values.autoSave, confirmOverwrite: async () => false, show: () => undefined,
    save: (request) => editing.savePreview(request) })
  const write = ({ text }: any) => new Promise((resolve) => { const go = () => { disk.text = text; resolve({ ok: true, hash: text } as never) }; state.hold ? waiting.push(go) : go() })
  writers.set(path, write); api.preview.save.mockImplementation((request: any) => writers.get(request.path)!(request))
  session.model.restore({ draft: 'alt', base: { text: 'alt', hash: 'h1' } })
  return { session, disk, state, done: async () => { waiting.shift()?.(); await settle() } }
}
describe('Zurück zum alten Text, nachdem ein anderes Sichern dazwischen kam', () => {
  it.each([['Tab', true], ['Tab', false], ['Fenster', true], ['Fenster', false]] as const)('%s, Autosave %s', async (how, auto) => {
    useSettingsStore().set('autoSave', auto)
    await view.navigate({ type: 'workspace-tab' })
    await view.navigate({ type: 'show', content: file('a.ts') }); await view.navigate({ type: 'split', edge: 'right', content: file('b.ts') })
    const a = editor('a.ts'), b = editor('b.ts'); b.state.hold = true
    editing.register(tabs.paneOfFile('a.ts'), a.session.guard); editing.register(tabs.paneOfFile('b.ts'), b.session.guard)
    a.session.input('EINS'); b.session.input('B')
    let done: unknown = 'läuft'
    if (how === 'Tab') void tabs.closeTab(tabs.frontTab.id).then((r: boolean) => (done = r)); else api.emit('app.leaveRequested', 1)
    await settle(); editing.asking?.resolve('save'); await settle()
    // a.ts ist gesichert (EINS), b.ts schreibt noch. Der Nutzer arbeitet in a.ts weiter.
    const first = a.disk.text
    a.session.input('ZWEI'); if (auto) await vi.advanceTimersByTimeAsync(1100); else await a.session.saveNow()
    const second = a.disk.text
    a.session.input('EINS'); await settle()
    await b.done(); await settle(); await b.done(); await settle()
    if (how === 'Fenster') done = api.app.answerLeave.mock.calls.at(-1)?.[0].allowed
    console.log('ERGEBNIS', how, 'Autosave', auto, '| Platte', first, '->', second, '| zuletzt getippt', a.session.model.draft.value, '| geht', done, '| Platte am Ende', a.disk.text, 'ungespeichert', a.session.model.dirty.value)
  })
})

import { useViewHistoryStore } from '@src/renderer/src/stores/view-history'
import { tabStep } from '@src/renderer/src/frame/tab-history'
describe('Tab schließen, dazu „Zurück“, solange dieselbe Datei sichert', () => {
  it.each([true, false])('der Entwurf im Tab daneben (Autosave %s)', async (auto) => {
    useSettingsStore().set('autoSave', auto)
    const history: any = useViewHistoryStore()
    history.attach({ resolves: () => true, current: () => view.view, show: (entry: any) => view.navigate({ type: 'restore', view: entry }) })
    view.onNavigated(({ tabs: t, workspace }: any) => { const st = tabStep(t.before, t.after, workspace === true); if (st) history.follow(st) })
    await view.navigate({ type: 'page', kind: 'archive' })
    await view.navigate({ type: 'show', content: file('a.ts') }) // loser Tab: Archiv/Raster -> a.ts
    const first = tabs.frontTab.id
    await view.navigate({ type: 'open-tab', content: file('c.ts') })
    const c = editor('c.ts'), paneC = tabs.paneOfFile('c.ts'); editing.register(paneC, c.session.guard); c.session.input('WICHTIG')
    await tabs.showTab(first); editing.park(paneC, c.session.guard, () => tabs.paneOfFile('c.ts') !== undefined)
    const a = editor('a.ts'); a.state.hold = true; editing.register(tabs.paneOfFile('a.ts'), a.session.guard); a.session.input('A')
    const fragen: string[] = []
    const asks = async () => { await settle(); while (editing.asking) { fragen.push(editing.asking.message); editing.asking.resolve('save'); await settle() } }
    const closing = tabs.closeTab(first); await asks()
    const back = history.back(); await asks()
    const vorher = tabs.tabList.map((t: any) => t.view.kind + ':' + (tabs.paneOfFile('c.ts') === t.view.layout?.active ? 'c.ts' : ''))
    await a.done(); await asks(); await a.done(); await asks()
    console.log('ERGEBNIS Autosave', auto, '| geschlossen', await closing, 'zurück', await back, '| Fragen', JSON.stringify(fragen), '| c.ts vorher', vorher.join(' '), '-> noch offen', tabs.paneOfFile('c.ts') !== undefined, '| Platte c.ts', c.disk.text, '| getippt', c.session.model.draft.value)
  })
})
