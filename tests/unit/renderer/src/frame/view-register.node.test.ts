/**
 * Das Ansichtsregister (oberflaechen-architektur/21, A3): Typ-ID → Ansicht, gemerkter Name und Angaben → Typ, und
 * was den Start einer Erweiterung scheitern lässt (Entscheidungen 22, 51 und 105).
 */
import { createPinia, setActivePinia } from 'pinia'
import * as v from 'valibot'
import { beforeEach, describe, expect, it } from 'vitest'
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
})
