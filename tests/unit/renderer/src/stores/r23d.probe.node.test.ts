/** r23d: Zufallsprobe mit echten Stores, echter Vorschau-Logik und echtem Vue-Auf- und Abbau. */
import { writeFileSync, readFileSync, existsSync } from 'node:fs'
import { createPinia, setActivePinia } from 'pinia'
import { it, vi } from 'vitest'
import { createRenderer, defineComponent, h, onBeforeUnmount, onMounted, effectScope } from 'vue'
import { createFakeApi } from '@tests/unit/fake-api'
import { useFakeApi } from '@tests/unit/api-module'
import { usePreviewFeed } from '@src/renderer/src/composables/use-preview-feed'
import { useMarkdownDraft } from '@src/renderer/src/composables/use-markdown-draft'
import { closePaneKindPanes } from '@src/renderer/src/composables/use-closing-pane-kinds'
import { corePlugins } from '@src/shared/plugins'
import { useAnswerPluginLeaving } from '@src/renderer/src/plugins/leaving'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { useSettingsStore } from '@src/renderer/src/stores/settings'
import { useLeaveGuardsStore } from '@src/renderer/src/stores/leave-guards'
import { usePluginRegisterStore } from '@src/renderer/src/stores/plugin-register'
import { useViewStore } from '@src/renderer/src/stores/view'
import { useViewPanesStore } from '@src/renderer/src/stores/view-panes'
import { useViewTabsStore } from '@src/renderer/src/stores/view-tabs'
import { useViewHistoryStore } from '@src/renderer/src/stores/view-history'
import { tabStep } from '@src/renderer/src/frame/tab-history'
import { single, split } from '@src/renderer/src/frame/layout'

vi.mock('@src/shared/plugins', async () => {
  const { definePlugin } = await import('@src/shared/plugins/define')
  return { corePlugins: [definePlugin({ id: 'probe', contract: {}, messages: { de: {}, en: {} }, settings: {}, menuCommands: {}, pages: {}, paneKinds: { probe: { files: ['.probe'] } } } as never)] }
})

const E = process.env
const cfg = {
  from: Number(E.R23_FROM ?? 1), n: Number(E.R23_N ?? 200), out: E.R23_OUT!, steps: Number(E.R23_STEPS ?? 18),
  modal: E.R23_MODAL !== '0', retype: E.R23_RETYPE === '1', undo: E.R23_UNDO === '1', views: E.R23_VIEWS === '1', dup: E.R23_DUP === '1',
  noTypeWhile: E.R23_QUIET === '1', script: E.R23_SCRIPT, verbose: E.R23_VERBOSE === '1', noOver: E.R23_NOOVER === '1'
}
const FILES = ['a.md', 'b.ts', 'c.md', 'd.probe']
type Step = { op: string; r: number[] }

function rng(seed: number) {
  let a = seed * 2654435761 >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const OPS: [string, number][] = [['type', 7], ['open', 5], ['show', 2], ['split', 2], ['front', 4], ['closeTab', 5], ['closePane', 3], ['closeOthers', 1], ['back', 2], ['fwd', 1], ['window', 2], ['workspace', 2], ['plugin', 1.5], ['auto', 1], ['done', 7], ['second', 2], ['cmdS', 1.5], ['answer', 9], ['toTab', 1], ['tick', 1], ['mode', 1.5]]
const SUM = OPS.reduce((s, [, w]) => s + w, 0)
function scriptOf(seed: number): Step[] {
  const r = rng(seed)
  const pick = () => { let x = r() * SUM; for (const [o, w] of OPS) if ((x -= w) < 0) return o; return 'tick' }
  const pre: Step[] = [{ op: 'open', r: [r(), r(), r()] }, { op: 'type', r: [r(), 0.9, r()] }, { op: 'open', r: [r(), r(), r()] }, { op: 'type', r: [r(), 0.9, r()] }]
  return [...pre, ...Array.from({ length: cfg.steps }, () => ({ op: pick(), r: [r(), r(), r()] }))]
}

const node = () => ({ parent: null as any, children: [] as any[] })
const { createApp } = createRenderer<any, any>({
  createElement: node, createText: node, createComment: node, setText() {}, setElementText() {}, patchProp() {},
  insert(el, parent, anchor) { if (el.parent) el.parent.children.splice(el.parent.children.indexOf(el), 1); el.parent = parent; const at = anchor ? parent.children.indexOf(anchor) : -1; at < 0 ? parent.children.push(el) : parent.children.splice(at, 0, el) },
  remove(el) { const p = el.parent; if (p) p.children.splice(p.children.indexOf(el), 1); el.parent = null },
  parentNode: (el) => el.parent, nextSibling: (el) => el.parent?.children[el.parent.children.indexOf(el) + 1] ?? null
})

async function run(seed: number, steps: Step[]) {
  const R = rng(seed + 777777)
  const api: any = useFakeApi(createFakeApi())
  setActivePinia(createPinia())
  const view = useViewStore(), tabs = useViewTabsStore(), panes = useViewPanesStore(), editing = useEditingStore(), history = useViewHistoryStore()
  useLeaveGuardsStore()
  const settings = useSettingsStore()
  settings.set('autoSave', R() < 0.5)
  const own = effectScope()
  own.run(() => {
    editing.follow()
    useAnswerPluginLeaving()
  })
  if (cfg.views) {
    const v = await import('./r23d.views')
    v.connect(usePluginRegisterStore())
  } else usePluginRegisterStore().connectViews?.(() => [])
  history.attach({ resolves: () => true, current: () => view.view, show: (entry: any) => view.navigate({ type: 'restore', view: entry }) } as never)
  view.onNavigated(({ tabs: t, workspace }: any) => { const s = tabStep(t.before, t.after, workspace === true); if (s) history.follow(s) })

  // Hauptprozess
  const disk = new Map(FILES.map((f) => [f, { text: '0' + f, rev: 1 }]))
  const hash = (f: string) => 'h' + disk.get(f)!.rev
  let slow = R() < 0.6, failing = 0
  const writes: { path: string; text: string; go(ok: boolean): void }[] = []
  const slots = new Map<string, string>()
  const listeners = new Set<(u: any) => void>()
  const read = (f: string) => ({ kind: 'text' as const, text: disk.get(f)!.text, truncated: false, hash: hash(f) })
  const tell = (slot: string, path: string) => void Promise.resolve().then(() => { if (slots.get(slot) === path) for (const l of listeners) l({ slot, pane: slot, path, preview: read(path) }) })
  const preview = { show: ({ slot, path }: any) => { if (path) { slots.set(slot, path); tell(slot, path) } else slots.delete(slot) }, onUpdate: (l: any) => { listeners.add(l); return () => listeners.delete(l) } }
  const log: string[] = []
  api.preview.save.mockImplementation(({ path, text, expectedHash, overwrite }: any) => new Promise((resolve) => {
    const entry = { path, text, go(ok: boolean) {
      if (!ok) return resolve({ ok: false, reason: 'failed', message: 'x' })
      if (!overwrite && expectedHash !== hash(path)) return resolve({ ok: false, reason: 'changed', message: 'c' })
      const d = disk.get(path)!; d.text = text; d.rev++
      resolve({ ok: true, hash: hash(path) })
      for (const [slot, p] of slots) if (p === path) tell(slot, path)
    } }
    if (slow) writes.push(entry); else if (failing > 0) { failing--; entry.go(false) } else entry.go(true)
  }))
  const backups = new Map<string, any>(); let rev = 0
  api.preview.readMarkdownDraft.mockImplementation(async (p: string) => ({ draft: backups.get(p) ?? null }))
  api.preview.writeMarkdownDraft.mockImplementation(async ({ path, draft, expected }: any) => {
    if ((backups.get(path)?.revision ?? null) !== expected) return { reason: 'changed' }
    if (!draft) { backups.delete(path); return { revision: null } }
    backups.set(path, { ...draft, revision: 'r' + ++rev }); return { revision: 'r' + rev }
  })
  api.app.focusWindow.mockImplementation(() => undefined)
  api.app.checkingLeave.mockImplementation(() => undefined)

  // Oberfläche
  const live = new Map<string, { path: string; pane: string; model: any; input(t: string): void; saveNow(): any }>()
  const slotsOwner = new Map<string, object>()
  const slotApi = { claim: (p: any, o: object) => void slotsOwner.set(p, o), release: (p: any, o: object) => slotsOwner.get(p) === o && slotsOwner.delete(p) }
  let uid = 0
  const FileHost = defineComponent({ props: ['pane', 'path'], setup(props: any) {
    const id = String(++uid)
    const feed = usePreviewFeed({ path: props.path, pane: props.pane, name: props.path, isMarkdown: props.path.endsWith('.md'), area: () => undefined, focused: () => undefined, canSave: () => true, held: () => tabs.paneOfFile(props.path) !== undefined },
      { edits: editing, slots: slotApi, preview: preview as never, followSave: () => () => undefined, clearFailure: () => undefined })
    if (props.path.endsWith('.md')) useMarkdownDraft(props.path, feed.session, feed.preview, feed.settled)
    onMounted(() => { feed.start(); live.set(id, { path: props.path, pane: props.pane, model: feed.session.model, input: feed.session.input, saveNow: () => feed.session.saveNow() }) })
    onBeforeUnmount(() => { live.delete(id); feed.stop() })
    return () => h('x')
  } })
  const app = createApp(defineComponent({ setup: () => () => tabs.mountedTabs.map((tab: any) => h('t', { key: tab.id }, tabPanes(tab.layout).map((p: any) => h('p', { key: p.id }, p.content?.kind === 'file' ? [h(FileHost, { key: 'file:' + p.content.path, pane: p.id, path: p.content.path })] : [])))) }))
  const tabPanes = (layout: any): any[] => { const w = (n: any): any[] => n.kind === 'pane' ? [n] : n.children.flatMap(w); return w(layout.root) }
  app.use((await import('pinia')).getActivePinia() as never)
  app.config.warnHandler = () => undefined
  app.mount(node())

  const settle = async () => { for (let i = 0; i < 12; i++) await vi.advanceTimersByTimeAsync(0); for (let i = 0; i < 60; i++) await Promise.resolve() }
  // Orakel
  let seq = 0, now = 0
  const typed = new Map<string, { text: string; seq: number }>()
  const old = new Map<string, string[]>()
  const dropped = new Map<string, number>()
  const losses: any[] = []
  const ways: { id: number; kind: string; start: number; end?: number; result?: unknown }[] = []
  const events: { step: number; what: string }[] = []
  let windowId = 0, gone = false, pluginPending = false, pluginId = 0
  api.app.answerLeave.mockImplementation(({ requestId, allowed }: any) => { const w = ways.find((x) => x.kind === 'window' + requestId)!; w.end ??= now; w.result = allowed; if (allowed) gone = true })
  api.app.answerPluginLeaving.mockImplementation(({ requestId, allowed }: any) => { const w = ways.find((x) => x.kind === 'plugin' + requestId)!; w.end = now; w.result = allowed; if (allowed) pluginPending = true })
  const way = (kind: string, p: Promise<unknown>) => { const w: any = { id: ways.length, kind, start: now }; ways.push(w); void Promise.resolve(p).then((r) => { w.end = now; w.result = r === undefined ? 'void' : r }, (e) => { w.end = now; w.result = 'WURF ' + e }) }
  const front = () => { const ids = new Set(view.panes.map((p: any) => p.id)); return [...live.values()].filter((l) => ids.has(l.pane as never)).sort((a, b) => a.pane < b.pane ? -1 : 1) }
  const at = <T,>(list: readonly T[], r: number): T | undefined => list[Math.floor(r * list.length)]
  const check = () => {
    for (const [path, t] of typed) {
      if (dropped.get(path) === t.seq || (t as any).lost) continue
      const inFlight = writes.some((w) => w.path === path)
      const open = tabs.paneOfFile(path as never) !== undefined && !gone
      const alive = open && ([...live.values()].some((l) => l.path === path && l.model.draft.value === t.text) || parkedText(path) === t.text)
      if (disk.get(path)!.text === t.text && !inFlight) continue
      if (alive || (inFlight && !gone)) continue
      if (gone && inFlight) { const last = writes.filter((w) => w.path === path).at(-1)!; if (last.text === t.text) continue }
      ;(t as any).lost = true
      losses.push({ step: now, path, text: t.text, disk: disk.get(path)!.text, backup: backups.get(path)?.text === t.text, gone, open, conflict: overwrote.has(path) })
    }
  }
  const overwrote = new Set<string>()
  // Der gehaltene Entwurf: über matchesReviewSource lesbar, ohne ihn zu nehmen.
  const parkedText = (path: string) => { const t = typed.get(path)!.text; return editing.hasUnsaved('all') && !editing.matchesReviewSource(path, ' ') && editing.matchesReviewSource(path, t) ? t : undefined }

  const openable = (r: number) => FILES[Math.floor(r * FILES.length)]!
  const file = (path: string) => ({ kind: 'file' as const, path })
  async function answerNow(r: number) {
    const q: any = editing.asking; if (!q) return
    const ids = q.choices.map((c: any) => c.id)
    let id: string
    if (ids.includes('overwrite')) { id = r < 0.6 && !cfg.noOver ? 'overwrite' : 'cancel'; if (id === 'overwrite') for (const f of FILES) if (q.message.includes(f)) overwrote.add(f) }
    else id = r < 0.6 ? 'save' : r < 0.9 ? 'discard' : 'cancel'
    if (!ids.includes(id)) id = 'cancel'
    if (id === 'discard') for (const f of FILES) if (q.message.includes(f) && typed.has(f)) dropped.set(f, typed.get(f)!.seq)
    events.push({ step: now, what: 'answer ' + id + ' ' + FILES.filter((f) => q.message.includes(f)).join('+') })
    q.resolve(id)
  }
  async function act({ op, r: [a, b, c] }: { op: string; r: number[] }) {
    const asks = !!editing.asking
    if (asks && cfg.modal && !['answer', 'done', 'second', 'window', 'plugin', 'tick', 'mode'].includes(op)) return 'gesperrt'
    if (cfg.noTypeWhile && op === 'type' && ways.some((w) => w.end === undefined)) return 'still'
    switch (op) {
      case 'type': { const f = at(front(), a!); if (!f || !f.model.editing.value) return '-'
        const before = old.get(f.path) ?? []
        let text = 't' + ++seq
        if (cfg.undo && b! < 0.12) text = f.model.base.value?.text ?? text
        else if (cfg.retype && b! < 0.4 && before.length) text = at(before, c!)!
        old.set(f.path, [...before, text]); typed.set(f.path, { text, seq }); overwrote.delete(f.path)
        f.input(text); events.push({ step: now, what: 'type ' + f.path }); return f.path + '=' + text }
      case 'open': { const p = openable(a!); way('open', view.navigate({ type: 'open-tab', content: file(p) } as never)); return p }
      case 'show': { const p = openable(a!); way('show', view.navigate({ type: 'show', content: file(p) } as never)); return p }
      case 'split': { const p = openable(a!); way('split', view.navigate({ type: 'split', edge: 'right', content: file(p) } as never)); return p }
      case 'front': { const t = at(tabs.tabList, a!); if (!t) return '-'; way('front', tabs.showTab(t.id)); return String(t.id) }
      case 'closeTab': { const t = at(tabs.tabList, a!); if (!t) return '-'; way('closeTab', tabs.closeTab(t.id)); return String(t.id) }
      case 'closeOthers': { const t = at(tabs.tabList, a!); if (!t) return '-'; way('closeOthers', tabs.closeOtherTabs(t.id)); return String(t.id) }
      case 'closePane': { const p: any = at(view.panes, a!); if (!p) return '-'; way('closePane', view.navigate({ type: 'close-pane', pane: p.id } as never)); return p.id }
      case 'toTab': { const p: any = at(view.panes, a!); if (!p?.content) return '-'; way('toTab', tabs.moveToTab(p.id)); return p.id }
      case 'back': way('back', history.back()); return ''
      case 'fwd': way('fwd', history.forward()); return ''
      case 'window': { const id = ++windowId; ways.push({ id: ways.length, kind: 'window' + id, start: now }); api.emit('app.leaveRequested', id); return String(id) }
      case 'plugin': { const id = ++pluginId; ways.push({ id: ways.length, kind: 'plugin' + id, start: now }); api.emit('app.pluginLeaving', { requestId: id, plugin: 'probe' }); return String(id) }
      case 'workspace': { const p = openable(a!); let l: any = single('n1' as never, file(p) as never); if (b! < 0.5) l = split(l, 'n1' as never, 'right', 'n2' as never, file(cfg.dup ? p : FILES[(FILES.indexOf(p) + 1 + Math.floor(c! * 3)) % 4]!) as never)
        way('workspace', c! < 0.5 ? view.switchWorkspace(l) : view.navigate({ type: 'workspace-tab', layout: l } as never)); return p }
      case 'auto': settings.set('autoSave', !settings.values.autoSave); return String(settings.values.autoSave)
      case 'mode': if (a! < 0.4) slow = !slow; else failing = 1; return slow + '/' + failing
      case 'done': { const w = writes.shift(); if (!w) return '-'; const ok = !(b! < 0.12); w.go(ok); return w.path + '=' + w.text + (ok ? '' : ' scheitert') }
      case 'second': await vi.advanceTimersByTimeAsync(1000); return ''
      case 'cmdS': { const f = at(front(), a!); if (!f) return '-'; void f.saveNow(); events.push({ step: now, what: 'cmdS ' + f.path }); return f.path }
      case 'answer': if (!asks) return '-'; { const m = editing.asking!.message; await answerNow(a!); return m + ' -> ' + events.at(-1)!.what }
      default: return ''
    }
  }
  const trace: string[] = []
  const stand = () => JSON.stringify({ tabs: tabs.tabList.map((t: any) => (t.front ? '*' : '') + t.id + ':' + tabPanesOf(t.view)), disk: Object.fromEntries([...disk].map(([f, d]) => [f, d.text])), live: [...live.values()].map((l) => l.path + '=' + l.model.draft.value + (l.model.dirty.value ? '!' : '') + (l.model.notice.value ? '?' : '')), ask: editing.asking?.message ?? '', open: writes.map((w) => w.path + '=' + w.text), ways: ways.map((w) => w.kind + ':' + (w.end === undefined ? '…' : w.result)) })
  const tabPanesOf = (v: any): string => v.kind === 'open' ? tabPanes(v.layout).map((p) => p.content?.path ?? '-').join('|') : v.kind
  async function step(s: Step) {
    now++
    const did = await act(s as never)
    await settle()
    if (pluginPending && !gone) { pluginPending = false; closePaneKindPanes(corePlugins as never, 'probe', 'Probe'); await settle() }
    if (!gone) check()
    trace.push(s.op + ' ' + did + ' ' + stand())
  }
  let stepsRun = 0
  for (const s of steps) { if (gone) break; stepsRun++; await step(s) }
  for (let i = 0; i < 60 && !gone; i++) {
    if (editing.asking) await step({ op: 'answer', r: [R(), 0, 0] })
    else if (writes.length) await step({ op: 'done', r: [0, 1, 0] })
    else if (ways.some((w) => w.end === undefined)) { await step({ op: 'second', r: [0, 0, 0] }); if (!editing.asking && !writes.length && i > 40) break }
    else break
  }
  if (gone) { while (writes.length) { writes.shift()!.go(true); await settle() } check() }
  own.stop(); app.unmount(); await settle()
  return { seed, losses, ways, events, trace, stepsRun, auto: undefined }
}

it('r23d Zufallsprobe', async () => {
  vi.useFakeTimers()
  vi.stubGlobal('window', new EventTarget())
  const out: any[] = []
  if (cfg.script) { out.push(await run(Number(E.R23_FROM ?? 1), JSON.parse(readFileSync(cfg.script, 'utf8')))) }
  else for (let s = cfg.from; s < cfg.from + cfg.n; s++) { const r = await run(s, scriptOf(s)); out.push(r) }
  if (cfg.verbose) for (const r of out) { console.log(r.trace.join('\n')); console.log(JSON.stringify(r.losses), JSON.stringify(r.events)) }
  writeFileSync(cfg.out, JSON.stringify(out))
}, 3_600_000)
