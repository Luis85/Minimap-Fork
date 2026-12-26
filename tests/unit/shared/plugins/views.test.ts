/**
 * Ansichten in den Daten einer Erweiterung (`views`, oberflaechen-architektur/21): Pflicht `stored`, die Typ-ID, die
 * Liste der gleich geladenen Ansichten und die Übersetzung aus einem Manifest (Entscheidungen 54, 101, 105 und 108).
 */
import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { readManifest } from '@src/shared/extension-api/manifest'
import { corePlugins } from '@src/shared/plugins'
import {
  checkedPlugins,
  definePlugin,
  pluginProblem,
  viewTypeOf,
  type Plugin,
  type PluginView
} from '@src/shared/plugins/define'
import { manifestToPlugin } from '@src/shared/plugins/manifest-to-plugin'
import { registerPlugins } from '@src/shared/plugins/register'
import { probeManifest, userProbe } from '@tests/support/user-probe'
import mitAnsichten from '@fixtures/erweiterungen/manifeste/ansichten/mit-ansichten.json'

/** Die gleich geladenen Ansichten (A9, Entscheidung 101). Eine neue Ausnahme braucht hier eine Zeile. */
const EAGER_VIEWS: readonly string[] = []

const core = definePlugin({
  id: 'ansichten-probe',
  settings: {},
  menuCommands: {},
  pages: {},
  views: {
    zaehlung: {
      regions: ['pane', 'right'],
      title: () => 'Count',
      stored: true,
      name: 'count',
      params: v.object({
        path: v.pipe(v.string(), v.maxLength(200)),
        limit: v.optional(v.number(), 5)
      })
    },
    liste: { regions: ['left'], title: () => 'List', stored: false },
    datei: {
      regions: ['pane'],
      title: () => 'File',
      stored: true,
      name: 'file',
      params: v.object({ path: v.pipe(v.string(), v.maxLength(1000)) }),
      files: ['.count', '.stand.json']
    }
  }
})

const eagerOf = (list: readonly Plugin[]): string[] =>
  list.flatMap((plugin) =>
    Object.entries(plugin.views ?? {}).flatMap(([name, view]) => (view.eager ? [viewTypeOf(plugin, name)] : []))
  )

describe('views in den Daten', () => {
  it('die Typ-ID ist <erweiterung>.<name>, für Kern und Nutzer gleich', () => {
    expect(viewTypeOf(core, 'zaehlung')).toBe('ansichten-probe.zaehlung')
    expect(viewTypeOf({ ...core, origin: 'user' } as Plugin, 'zaehlung')).toBe('ansichten-probe.zaehlung')
  })

  it('ohne stored übersetzt die Datei nicht', () => {
    const plugin = definePlugin({
      id: 'ohne-stored',
      settings: {},
      menuCommands: {},
      pages: {},
      // @ts-expect-error `stored` ist Pflicht (Entscheidung 105): Jede Ansicht sagt, ob die App sie merkt.
      views: { liste: { regions: ['left'], title: () => 'List' } }
    })
    expect(plugin.id).toBe('ohne-stored')
  })

  it('ein Name mit Punkt ist ein Befund: Die Typ-ID hat genau einen', () => {
    const wrong = { ...core, views: { 'a.b': core.views.liste } } as unknown as Plugin
    expect(pluginProblem(wrong)).toBe('plugin-command-id:ansichten-probe:a.b')
  })
})

describe('Ansichten mit files', () => {
  it('ohne den Namen file ist es ein Befund, für Kern und Nutzer: Keine Datei fände sie', () => {
    const { datei, liste } = core.views
    const { name, ...unnamed } = datei
    expect(name).toBe('file')
    for (const view of [unnamed, { ...datei, name: 'session' }]) {
      const wrong: Plugin = { ...core, views: { liste, datei: view } }
      expect(pluginProblem(wrong)).toBe('plugin-view-files:ansichten-probe:datei')
      const user: Plugin = { ...userProbe(probeManifest('probe')), views: { datei: view } }
      expect(registerPlugins([], [user]).failed).toEqual(new Map([['probe', 'invalid-manifest']]))
    }
    expect(pluginProblem(core)).toBeUndefined()
  })

  it.each([
    ['ohne Punkt', 'canvas'],
    ['mit Großbuchstaben', '.Canvas'],
    ['nur ein Punkt', '.'],
    ['mit Ordner', '.a/b']
  ])('eine Endung %s ist ein Befund, auch neben einer guten: Sie fände still nie eine Datei', (_what, ending) => {
    const { datei } = core.views
    const wrong: Plugin = { ...core, views: { datei: { ...datei, files: ['.count', ending as `.${string}`] } } }
    expect(pluginProblem(wrong)).toBe('plugin-view-files:ansichten-probe:datei')
  })

  it('eine leere Liste zählt wie keine und braucht den Namen nicht', () => {
    const empty: Plugin = { ...core, views: { liste: { ...core.views.liste, files: [] } } }
    expect(pluginProblem(empty)).toBeUndefined()
  })
})

describe('Lebensdauer und Identität (oberflaechen-architektur/23)', () => {
  const { zaehlung, liste } = core.views
  const problem = (view: PluginView) => pluginProblem({ ...core, views: { liste, zaehlung: view } })

  it('ohne Neuaufbau umziehen kann nur, was montiert bleiben will; sonst ist es ein Befund', () => {
    expect(problem({ ...zaehlung, moves: true })).toBe('plugin-view-moves:ansichten-probe:zaehlung')
    expect(problem({ ...zaehlung, moves: true, keep: 'shown' })).toBe('plugin-view-moves:ansichten-probe:zaehlung')
    expect(problem({ ...zaehlung, moves: true, keep: 'mounted' })).toBeUndefined()
    expect(problem({ ...zaehlung, keep: 'mounted' })).toBeUndefined()
  })

  it('`identity` nennt eine Angabe, die das Schema kennt; sonst gälte derselbe Inhalt still als zwei', () => {
    const params = v.object({ id: v.string() })
    const { params: _params, ...plain } = zaehlung as PluginView
    expect(problem({ ...plain, params, identity: { of: 'session', param: 'id' } })).toBeUndefined()
    expect(problem({ ...plain, params, identity: { of: 'session', param: 'nummer' } })).toBe(
      'plugin-view-identity:ansichten-probe:zaehlung'
    )
    expect(problem({ ...plain, identity: { of: 'session', param: 'id' } })).toBe(
      'plugin-view-identity:ansichten-probe:zaehlung'
    )
  })

  it('gilt für Nutzer-Erweiterungen genauso: Ihr Manifest ist dann ungültig', () => {
    const user: Plugin = { ...userProbe(probeManifest('probe')), views: { liste: { ...liste, moves: true } } }
    expect(registerPlugins([], [user]).failed).toEqual(new Map([['probe', 'invalid-manifest']]))
  })
})

describe('gleich geladene Ansichten (eager)', () => {
  it('die Kern-Erweiterungen laden gleich nur, was die Liste nennt', () => {
    expect(eagerOf(corePlugins)).toEqual(EAGER_VIEWS)
  })

  it('eine Kern-Erweiterung darf es erklären, eine Nutzer-Erweiterung nicht: invalid-manifest', () => {
    const eager: Plugin = { ...core, views: { liste: { ...core.views.liste, eager: true } } }
    expect(eagerOf(checkedPlugins([eager]))).toEqual(['ansichten-probe.liste'])
    const user: Plugin = { ...userProbe(probeManifest('probe')), views: eager.views ?? {} }
    expect(pluginProblem(user)).toBe('plugin-view-eager:probe:liste')
    expect(registerPlugins([], [user]).failed).toEqual(new Map([['probe', 'invalid-manifest']]))
  })

  it('ein Manifest mit dieser Angabe lehnt readManifest ab', () => {
    const { liste } = mitAnsichten.contributes.views
    const manifest = { ...mitAnsichten, contributes: { views: { liste: { ...liste, eager: true } } } }
    expect(readManifest(manifest)).toEqual({ reason: 'invalid-manifest', issues: ['contributes.views'] })
  })
})

describe('views aus einem Manifest', () => {
  /** Das Beispiel ohne `views` liest der Host; `views` reicht nur dieser Test durch (Entscheidungen 54 und 108). */
  function example(views: object = mitAnsichten.contributes.views) {
    const { views: _locked, ...contributes } = mitAnsichten.contributes
    const read = readManifest({ ...mitAnsichten, contributes })
    if ('reason' in read) throw new Error(read.issues.join(', '))
    return manifestToPlugin({
      ...read.manifest,
      contributes: { ...read.manifest.contributes, views: views as never }
    })
  }

  it('manifestToPlugin macht dieselben Daten wie die Kern-Form', () => {
    const plugin = example()
    /** Texte und Schemas sind Funktionen: verglichen wird, was sie liefern. */
    const plain = (of: Plugin) =>
      Object.entries(of.views ?? {}).map(([name, { title, params, ...data }]) => ({
        type: viewTypeOf(of, name),
        title: title(of.messages?.en ?? {}),
        read: [{ path: 'a.count' }, { path: 'a.count', limit: 2 }, { path: 'a.count', limit: 'x' }, {}, null].map(
          (value) => {
            const read = params && v.safeParse(params, value)
            return read && { ok: read.success, value: read.success ? read.output : undefined }
          }
        ),
        ...data
      }))
    expect(plain(plugin)).toEqual(plain(core))
    expect(plain(plugin)[0]?.read.map((one) => one?.ok)).toEqual([true, true, false, false, false])
    expect(pluginProblem(plugin)).toBeUndefined()
  })

  it('eine Endung ohne Punkt fällt nicht still heraus: Die Erweiterung ist ungültig', () => {
    const { datei } = mitAnsichten.contributes.views
    const plugin = example({ datei: { ...datei, files: ['count'] } })
    expect(plugin.views?.['datei']?.files).toEqual(['count'])
    expect(registerPlugins([], [plugin]).failed).toEqual(new Map([[plugin.id, 'invalid-manifest']]))
  })

  it('ein Manifest ohne views bekommt keine', () => {
    expect(userProbe(probeManifest('probe'))).not.toHaveProperty('views')
  })

  it('ein echtes Manifest mit views lehnt readManifest ab, statt den Schlüssel zu streichen', () => {
    expect(readManifest(mitAnsichten)).toEqual({ reason: 'invalid-manifest', issues: ['contributes.views'] })
    const empty = { ...mitAnsichten, contributes: { views: {} } }
    expect(readManifest(empty)).toEqual({ reason: 'invalid-manifest', issues: ['contributes.views'] })
  })

  it('derselbe Name für Seite, Ribbon-Bereich, Inhaltsart und Ansicht: Die Erweiterung startet', () => {
    const manifest = probeManifest('gleich', {
      contributes: {
        pages: { zaehlung: { title: 'name' } },
        ribbonAreas: { zaehlung: { title: 'name', icon: 'list', overview: true, page: 'zaehlung' } },
        paneKinds: { zaehlung: { files: ['.count'] } }
      },
      messages: { en: { name: 'Count' } }
    })
    const plugin = userProbe(manifest)
    expect(registerPlugins([], [plugin])).toEqual({ plugins: [plugin], failed: new Map() })
    const withView: Plugin = { ...plugin, views: { zaehlung: core.views.liste } }
    expect(registerPlugins([], [withView])).toEqual({ plugins: [withView], failed: new Map() })
  })
})
