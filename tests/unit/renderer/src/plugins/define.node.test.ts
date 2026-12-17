import { describe, expect, it } from 'vitest'
import { corePlugins } from '@src/shared/plugins'
import { definePlugin } from '@src/shared/plugins/define'
import { pluginPages, rendererPlugins } from '@src/renderer/src/plugins'
import { defineRendererPlugin, type RendererPartsOf } from '@src/renderer/src/plugins/define'

// Eine Probe-Erweiterung für die Prüfungen, die die Liste der Kern-Erweiterungen nicht zeigt (erweiterungen/03).
const probe = definePlugin({
  id: 'probe',
  contract: {},
  messages: { de: { probe: { menu: 'Probe' } }, en: { probe: { menu: 'Probe' } } },
  settings: {},
  menuCommands: {
    open: { title: (m) => m.probe.menu, menu: 'diagnostics', section: 'probe', window: true },
    log: { title: (m) => m.probe.menu, menu: 'help', section: 'probe' }
  },
  pages: { probe: { filter: true }, later: {} }
})
const page = {}

describe('Renderer-Teile der Erweiterungen (erweiterungen/03)', () => {
  it('die Liste folgt den Kern-Erweiterungen; der Systemmonitor lädt seine Seite gleich (erweiterungen/04)', () => {
    expect(rendererPlugins.map(({ plugin }) => plugin.id)).toEqual(corePlugins.map(({ id }) => id))
    const monitor = pluginPages.find(([kind]) => kind === 'monitor')?.[1]
    // Gleich geladen, so bekommt die Überschrift beim Öffnen den Fokus.
    expect(monitor && 'component' in monitor).toBe(true)
  })

  it('eine Seite ist gleich geladen oder lazy; jeder Befehl ans Fenster hat seinen Handler', () => {
    const part = defineRendererPlugin(probe, {
      pages: { probe: { component: page }, later: { load: async () => ({ default: page }) } },
      commands: { open: () => () => undefined }
    })
    expect(Object.keys(part.pages)).toEqual(['probe', 'later'])
  })

  it('die Typprüfung verlangt jeden Teil, jede Seite und jeden Befehl ans Fenster', () => {
    // @ts-expect-error Der Teil von `probe` fehlt (TS1360).
    void ([] as const satisfies RendererPartsOf<[typeof probe]>)
    defineRendererPlugin(probe, {
      // @ts-expect-error Die Seite `later` fehlt.
      pages: { probe: { component: page } },
      commands: { open: () => () => undefined }
    })
    defineRendererPlugin(probe, {
      pages: { probe: { component: page }, later: { component: page } },
      // @ts-expect-error Der Befehl `open` geht ans Fenster und braucht einen Handler.
      commands: {}
    })
  })
})
