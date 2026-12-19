/**
 * Eine Probe-Erweiterung mit Ribbon-Bereich (erweiterungen/18), nur in Tests: Bereich `probe` vor Workflows, mit
 * Übersichtsseite `probe-page`, Fokus in die Liste und Namen aus dem eigenen Katalog. Tests setzen sie mit
 * `vi.mock('@src/shared/plugins', …)` in die Liste und zeigen so, dass sie ankommt und ohne fremde Datei unter
 * `src/` wieder geht.
 */
import { definePlugin } from '@src/shared/plugins/define'

const messages = {
  de: { probe: { area: 'Probe' } },
  en: { probe: { area: 'Probe area' } }
}

/**
 * Seite und Ribbon-Bereich der Probe. Eine Nutzer-Probe aus dem Manifest (`userProbe`) bekommt sie per Spread, bis
 * erweiterungen/29 Ribbon-Bereiche ins Manifest bringt.
 */
export const ribbonParts = {
  pages: { 'probe-page': {} },
  ribbonAreas: {
    probe: {
      title: (m: (typeof messages)['de']) => m.probe.area,
      icon: 'list',
      overview: true,
      page: 'probe-page',
      focus: true,
      before: 'workflows'
    }
  }
} as const

export const ribbonProbe = definePlugin({
  id: 'probe',
  contract: {},
  messages,
  settings: {},
  menuCommands: {},
  ...ribbonParts
})

/**
 * Eine zweite Probe mit Ribbon-Bereich ohne Übersicht (erweiterungen/22): nur eine Liste mit Fokus, vor Studio, wie
 * die Worktrees. So bleiben die Wege ohne Übersicht und der Zähler als bloße Zahl geprüft, wenn eine Kern-Erweiterung
 * mit solchem Bereich fehlt.
 */
export const listProbe = definePlugin({
  id: 'list-probe',
  contract: {},
  messages: {
    de: { listProbe: { area: 'Liste' } },
    en: { listProbe: { area: 'List' } }
  },
  settings: {},
  menuCommands: {},
  pages: {},
  ribbonAreas: {
    'list-probe': {
      title: (m) => m.listProbe.area,
      icon: 'list',
      overview: false,
      focus: true,
      before: 'studio'
    }
  }
})

/** Die Liste der Kern-Erweiterungen mit der Probe: für `vi.mock('@src/shared/plugins', …)`. */
export const withRibbonProbe = () => ({ corePlugins: [ribbonProbe] })

/** Die Liste mit beiden Proben: mit und ohne Übersicht. */
export const withBothProbes = () => ({ corePlugins: [ribbonProbe, listProbe] })
