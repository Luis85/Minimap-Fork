/**
 * Das Ansichtsregister (oberflaechen-architektur/21, A3): Typ-ID → Ansicht, gemerkter Name und Angaben → Typ, und
 * was den Start einer Erweiterung scheitern lässt (Entscheidungen 22, 51 und 105).
 */
import { createPinia, setActivePinia } from 'pinia'
import * as v from 'valibot'
import { beforeEach, describe, expect, it } from 'vitest'
import { computed } from 'vue'
import { usePluginStates } from '@src/renderer/src/composables/use-plugin-states'
import { registerViews } from '@src/renderer/src/frame/view-register'
import { defineRendererPlugin, slotsByPlugin } from '@src/renderer/src/plugins/define'
import { usePluginRegisterStore } from '@src/renderer/src/stores/plugin-register'
import { usePluginSlotsStore } from '@src/renderer/src/stores/plugin-slots'
import { definePlugin } from '@src/shared/plugins/define'
import { fakeApi } from '../../../api-module'

const load = async () => ({ default: {} })
const base = { settings: {}, menuCommands: {}, pages: {} }
const session = v.object({ id: v.string(), reading: v.optional(v.boolean(), false) })

/** Zwei Ansichten eines Namens, wie Leseansicht und Terminal einer Session; dazu eine Liste ohne Namen. */
const sessions = defineRendererPlugin(
  definePlugin({
    ...base,
    id: 'lesen',
    views: {
      reading: { regions: ['pane'], title: () => 'Reading', stored: true, name: 'session', params: session },
      list: { regions: ['left'], title: () => 'List', stored: false }
    }
  }),
  { pages: {}, views: { reading: { load, takes: ({ reading }) => reading }, list: { load } } }
)
const terminalPlugin = definePlugin({
  ...base,
  id: 'schreiben',
  views: { terminal: { regions: ['pane'], title: () => 'Terminal', stored: true, name: 'session', params: session } }
})
const terminal = defineRendererPlugin(terminalPlugin, {
  pages: {},
  views: { terminal: { load, takes: ({ reading }) => !reading } }
})
const terminalWithoutTakes = defineRendererPlugin(terminalPlugin, { pages: {}, views: { terminal: { load } } })

const register = (...parts: Parameters<typeof slotsByPlugin>[0][number][]) => registerViews(slotsByPlugin(parts))

describe('registerViews', () => {
  it('gibt zu einer Typ-ID die Ansicht mit Lader und Daten', () => {
    const { get, failed } = register(sessions, terminal)
    expect(failed).toEqual(new Map())
    expect(get('lesen.reading')).toMatchObject({ type: 'lesen.reading', plugin: 'lesen', load })
    expect(get('lesen.reading')?.spec).toBe(sessions.plugin.views.reading)
    expect(get('lesen.fehlt')).toBeUndefined()
    expect(get('session')).toBeUndefined()
  })

  it('gibt zu gemerktem Namen und Angaben den Typ; ohne Namen gilt die Typ-ID', () => {
    const { typeOf } = register(sessions, terminal)
    expect(typeOf('session', { id: 'a', reading: true })).toEqual({ type: 'lesen.reading' })
    // Die Angaben gehen durch das Schema: `reading` fehlt und gilt als `false`.
    expect(typeOf('session', { id: 'a' })).toEqual({ type: 'schreiben.terminal' })
    expect(typeOf('lesen.list', {})).toEqual({ type: 'lesen.list' })
  })

  it('unbekannter Name und Angaben, die keine nimmt, sind zwei Gründe', () => {
    const { typeOf } = register(sessions, terminal)
    expect(typeOf('costs', {})).toEqual({ reason: 'unknown-type' })
    expect(typeOf('session', { id: 1 })).toEqual({ reason: 'invalid-params' })
    expect(typeOf('session', undefined)).toEqual({ reason: 'invalid-params' })
  })

  it('es gilt die erste, die ja sagt, in der Folge der Anmeldung', () => {
    const greedy = defineRendererPlugin(terminalPlugin, {
      pages: {},
      views: { terminal: { load, takes: () => true } }
    })
    const { failed, typeOf } = register(greedy, sessions)
    expect(typeOf('session', { id: 'a', reading: true })).toEqual({ type: 'schreiben.terminal' })
    // `takes` brauchen nur die Ansichten des geteilten Namens, nicht die übrigen der Erweiterung (`lesen.list`).
    expect(failed).toEqual(new Map())
  })

  it('teilt die zweite einen Namen und fehlt einer takes, scheitert nur die zweite Erweiterung', () => {
    const late = register(sessions, terminalWithoutTakes)
    expect(late.failed).toEqual(new Map([['schreiben', 'name-conflict']]))
    expect(late.typeOf('session', { id: 'a', reading: true })).toEqual({ type: 'lesen.reading' })
    // Fehlt es der ersten, scheitert ebenso die zweite; ihre übrigen Ansichten fallen mit ihr weg.
    const early = register(terminalWithoutTakes, sessions)
    expect(early.failed).toEqual(new Map([['lesen', 'name-conflict']]))
    expect(early.get('lesen.list')).toBeUndefined()
    expect(early.get('schreiben.terminal')).toBeDefined()
  })

  it('teilen sich zwei Ansichten einer Erweiterung einen Namen ohne takes, scheitert sie', () => {
    const view = { regions: ['pane'], title: () => 'A', stored: true, name: 'file' } as const
    const twins = defineRendererPlugin(definePlugin({ ...base, id: 'zwilling', views: { a: view, b: view } }), {
      pages: {},
      views: { a: { load, takes: () => true }, b: { load } }
    })
    expect(register(twins).failed).toEqual(new Map([['zwilling', 'name-conflict']]))
  })

  it('zwei gleiche Typ-IDs: Die zweite Erweiterung scheitert, die erste behält ihre Ansicht', () => {
    const again = defineRendererPlugin(terminalPlugin, {
      pages: {},
      views: { terminal: { load: async () => ({ default: {} }), takes: () => true } }
    })
    const { failed, get } = register(terminal, again)
    expect(failed).toEqual(new Map([['schreiben', 'name-conflict']]))
    expect(get('schreiben.terminal')?.load).toBe(load)
  })
})

const file = { regions: ['pane'], title: () => 'File', stored: true, name: 'file' } as const
const path = v.object({ path: v.string() })

/** Die allgemeine Ansicht für Dateien, ohne `files` und ohne `takes`. */
const preview = defineRendererPlugin(
  definePlugin({ ...base, id: 'vorschau', views: { file: { ...file, params: path } } }),
  {
    pages: {},
    views: { file: { load } }
  }
)

/** Eine Erweiterung mit einer Ansicht für Dateien dieser Endungen. */
const forFiles = (id: string, ...files: `.${string}`[]) =>
  defineRendererPlugin(definePlugin({ ...base, id, views: { own: { ...file, params: path, files } } }), {
    pages: {},
    views: { own: { load } }
  })

describe('Ansichten mit files', () => {
  it('neben der allgemeinen für file gilt die mit files, gleich in welcher Folge, ohne takes', () => {
    const drawing = forFiles('zeichnung', '.canvas')
    for (const { failed, typeOf } of [register(preview, drawing), register(drawing, preview)]) {
      expect(failed).toEqual(new Map())
      expect(typeOf('file', { path: 'notizen/plan.canvas' })).toEqual({ type: 'zeichnung.own' })
      expect(typeOf('file', { path: 'notizen/plan.md' })).toEqual({ type: 'vorschau.file' })
      expect(typeOf('file', { path: 'plan.canvas.md' })).toEqual({ type: 'vorschau.file' })
    }
  })

  it('die Endung gilt ohne Groß- und Kleinschreibung und darf mehrteilig sein, wie bei paneKinds', () => {
    const { typeOf } = register(preview, forFiles('story', '.diagrams.json'))
    expect(typeOf('file', { path: 'docs/Fluss.Diagrams.JSON' })).toEqual({ type: 'story.own' })
    expect(typeOf('file', { path: 'docs/fluss.json' })).toEqual({ type: 'vorschau.file' })
  })

  it('belegen zwei dieselbe Endung, scheitert keine, und die frühere gilt, auch vor einer genaueren', () => {
    const [first, second] = [forFiles('erste', '.count'), forFiles('zweite', '.count', '.stand.count')]
    const { failed, typeOf } = register(first, second)
    expect(failed).toEqual(new Map())
    expect(typeOf('file', { path: 'a.stand.count' })).toEqual({ type: 'erste.own' })
    expect(register(second, first).typeOf('file', { path: 'a.count' })).toEqual({ type: 'zweite.own' })
  })

  it('nennt eine mit files doch takes, gilt es: Sagt es nein, zeigt die allgemeine die Datei', () => {
    const { plugin } = forFiles('zeichnung', '.canvas')
    const picky = defineRendererPlugin(plugin, {
      pages: {},
      views: { own: { load, takes: ({ path: at }) => at.startsWith('plan') } }
    })
    const { typeOf } = register(picky, preview)
    expect(typeOf('file', { path: 'plan.canvas' })).toEqual({ type: 'zeichnung.own' })
    expect(typeOf('file', { path: 'alt.canvas' })).toEqual({ type: 'vorschau.file' })
  })

  it('läuft ihre Erweiterung nicht, gilt die nächste laufende, sonst die allgemeine', () => {
    const parts = slotsByPlugin([forFiles('erste', '.count'), forFiles('zweite', '.count'), preview])
    const typeOf = (...off: string[]) =>
      registerViews(parts, (id) => !off.includes(id)).typeOf('file', { path: 'a.count' })
    expect(typeOf('erste')).toEqual({ type: 'zweite.own' })
    expect(typeOf('erste', 'zweite')).toEqual({ type: 'vorschau.file' })
    // Ohne `files` behält eine abgeschaltete Erweiterung ihren Typ.
    expect(typeOf('erste', 'zweite', 'vorschau')).toEqual({ type: 'vorschau.file' })
  })

  it('unter Ansichten ohne files gilt weiter takes: Fehlt es einer, scheitert die spätere', () => {
    const drawing = forFiles('zeichnung', '.canvas')
    const plugin = definePlugin({ ...base, id: 'andere', views: { file: { ...file, params: path } } })
    const without = defineRendererPlugin(plugin, { pages: {}, views: { file: { load } } })
    expect(register(drawing, preview, without).failed).toEqual(new Map([['andere', 'name-conflict']]))
    const markdown = (yes: boolean) => ({
      load,
      takes: ({ path: at }: { path: string }) => at.endsWith('.md') === yes
    })
    const text = defineRendererPlugin(preview.plugin, { pages: {}, views: { file: markdown(false) } })
    const reader = defineRendererPlugin(plugin, { pages: {}, views: { file: markdown(true) } })
    const { failed, typeOf } = register(text, reader, drawing)
    expect(failed).toEqual(new Map())
    expect(typeOf('file', { path: 'a.md' })).toEqual({ type: 'andere.file' })
    expect(typeOf('file', { path: 'a.txt' })).toEqual({ type: 'vorschau.file' })
    expect(typeOf('file', { path: 'a.canvas' })).toEqual({ type: 'zeichnung.own' })
  })

  it('eine leere Liste zählt wie keine: Der geteilte Name braucht takes, allein gilt die Ansicht', () => {
    const empty = forFiles('leer')
    expect(register(preview, empty).failed).toEqual(new Map([['leer', 'name-conflict']]))
    expect(register(empty).typeOf('file', { path: 'a.md' })).toEqual({ type: 'leer.own' })
  })

  it('ohne path in den Angaben und ohne allgemeine Ansicht nimmt keine die Angaben', () => {
    const { typeOf } = register(forFiles('zeichnung', '.canvas'))
    expect(typeOf('file', { path: 'a.md' })).toEqual({ reason: 'invalid-params' })
    expect(typeOf('file', { name: 'a.canvas' })).toEqual({ reason: 'invalid-params' })
    expect(typeOf('file', undefined)).toEqual({ reason: 'invalid-params' })
  })
})

describe('defineRendererPlugin mit views', () => {
  it('fehlt der Lader einer erklärten Ansicht, übersetzt die Datei nicht', () => {
    // @ts-expect-error `views` ist Pflicht, sobald die Daten Ansichten nennen.
    expect(defineRendererPlugin(terminalPlugin, { pages: {} }).plugin.id).toBe('schreiben')
    // @ts-expect-error Jede erklärte Ansicht braucht ihren Teil.
    expect(defineRendererPlugin(terminalPlugin, { pages: {}, views: {} }).plugin.id).toBe('schreiben')
  })

  it('eine Ansicht ohne Daten übersetzt nicht', () => {
    const plain = definePlugin({ ...base, id: 'ohne' })
    // @ts-expect-error Die Daten nennen keine Ansicht.
    expect(defineRendererPlugin(plain, { pages: {}, views: { fremd: { load } } }).plugin.id).toBe('ohne')
  })
})

describe('das Register im Fenster', () => {
  beforeEach(() => {
    fakeApi()
    setActivePinia(createPinia())
  })

  it('hält die Ansichten der angemeldeten Teile; ohne Teile bleibt es leer', () => {
    const slots = usePluginSlotsStore()
    const plugins = usePluginRegisterStore()
    expect(plugins.views.get('lesen.list')).toBeUndefined()
    slots.parts = slotsByPlugin([sessions, terminal])
    expect(plugins.views.get('lesen.list')?.plugin).toBe('lesen')
    expect(usePluginStates().failures.value).toEqual(new Map())
  })

  it('scheitert eine Erweiterung an ihren Ansichten, läuft sie nicht, mit Grund; die erste läuft', () => {
    const { running, failures, states } = usePluginStates()
    const inbox = defineRendererPlugin(
      definePlugin({ ...base, id: 'inbox', views: { terminal: terminalPlugin.views.terminal } }),
      { pages: {}, views: { terminal: { load } } }
    )
    const canvas = defineRendererPlugin(
      definePlugin({ ...base, id: 'canvas', views: { terminal: terminalPlugin.views.terminal } }),
      { pages: {}, views: { terminal: { load } } }
    )
    usePluginSlotsStore().parts = slotsByPlugin([canvas, inbox])
    expect(failures.value).toEqual(new Map([['inbox', 'name-conflict']]))
    expect(running.value.has('canvas')).toBe(true)
    expect(running.value.has('inbox')).toBe(false)
    expect(states.value.get('inbox')).toEqual({ state: 'off' })
  })

  it('eine Ansicht mit files folgt dem Schalter: aus zeigt die allgemeine die Datei, wieder an wieder sie', () => {
    usePluginSlotsStore().parts = slotsByPlugin([preview, forFiles('canvas', '.canvas')])
    const plugins = usePluginRegisterStore()
    const type = computed(() => plugins.views.typeOf('file', { path: 'plan.canvas' }))
    expect(type.value).toEqual({ type: 'canvas.own' })
    usePluginStates().setEnabled('canvas', false)
    expect(type.value).toEqual({ type: 'vorschau.file' })
    usePluginStates().setEnabled('canvas', true)
    expect(type.value).toEqual({ type: 'canvas.own' })
  })

  it('teilen zwei Erweiterungen ihre ID, läuft die erste weiter und steht nicht als fehlgeschlagen', () => {
    const { running, failures, states } = usePluginStates()
    const canvasPlugin = definePlugin({ ...base, id: 'canvas', views: { terminal: terminalPlugin.views.terminal } })
    const first = defineRendererPlugin(canvasPlugin, { pages: {}, views: { terminal: { load } } })
    const second = defineRendererPlugin(canvasPlugin, {
      pages: {},
      views: { terminal: { load: async () => ({ default: {} }) } }
    })
    usePluginSlotsStore().parts = slotsByPlugin([first, second])
    const { views } = usePluginRegisterStore()
    expect(views.failed).toEqual(new Map([['canvas', 'name-conflict']]))
    expect(views.get('canvas.terminal')?.load).toBe(load)
    expect(running.value.has('canvas')).toBe(true)
    expect(states.value.get('canvas')).toEqual({ state: 'ready' })
    expect(failures.value).toEqual(new Map())
  })

  it('teilen zwei Erweiterungen ihre ID, trägt die zweite gar nichts bei, auch keine Fähigkeit', () => {
    const canvasPlugin = definePlugin({ ...base, id: 'canvas', views: { terminal: terminalPlugin.views.terminal } })
    const [one, two] = [{ name: 'eins' }, { name: 'zwei' }]
    const part = (item: object) =>
      defineRendererPlugin(canvasPlugin, {
        pages: {},
        views: { terminal: { load } },
        statusItems: [item],
        followers: () => []
      })
    const slots = usePluginSlotsStore()
    slots.parts = slotsByPlugin([part(one), part(two)])
    expect(slots.statusItems).toEqual([one])
    expect(slots.followers.map(([id]) => id)).toEqual(['canvas'])
    expect(slots.known).toEqual([slots.parts[0]])
  })
})
