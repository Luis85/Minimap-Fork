// Die Kernbereiche als feste Kern-Erweiterungen (oberflaechen-architektur/26): angemeldet mit Namen aus dem Katalog,
// ohne Schalter. Solange ein Bereich nicht umgezogen ist, ist seine Erweiterung nur Hülle; zieht er um, kommt er aus
// `HULLS` heraus.
import { describe, expect, it } from 'vitest'
import { LATE_RESERVED } from '@src/shared/extension-api/discover'
import { corePlugins } from '@src/shared/plugins'
import { corePluginsWithContract } from '@src/shared/plugins/contracts'
import type { Plugin } from '@src/shared/plugins/define'
import { messagesOfPlugin } from '@src/shared/plugins/messages'
import { switchedOff } from '@src/shared/plugins/order'

const NAMES: Readonly<Record<string, readonly [de: string, en: string]>> = {
  sessions: ['Sessions', 'Sessions'],
  terminal: ['Terminal', 'Terminal'],
  board: ['Feature Backlog', 'Feature Backlog'],
  workflows: ['Workflows', 'Workflows'],
  explorer: ['Dateien', 'Files'],
  preview: ['Vorschau', 'Preview'],
  'work-contexts': ['Arbeitsstände', 'Work Contexts'],
  settings: ['Einstellungen', 'Settings'],
  costs: ['Kosten', 'Costs'],
  autopilot: ['Autopilot', 'Autopilot'],
  'agent-access': ['Agentenzugriff', 'Agent access'],
  'project-map': ['Projektkarte', 'Project map'],
  'outside-import': ['Import', 'Import'],
  whiteboard: ['Whiteboard', 'Whiteboard'],
  accounts: ['Konten', 'Accounts']
}
/** Die Bereiche, die noch nicht umgezogen sind. */
const HULLS = Object.keys(NAMES)

// Breit typisiert: Die Probe „Entfernen“ übersetzt diesen Test auch ohne einen der Einträge.
const list: readonly Plugin[] = corePlugins
const withContract: readonly Plugin[] = corePluginsWithContract
const byId = (id: string): Plugin | undefined => list.find((plugin) => plugin.id === id)

describe('Kernbereiche als feste Kern-Erweiterungen (oberflaechen-architektur/26)', () => {
  it('die festen sind Git und die fünfzehn Kernbereiche, nach den schon bestehenden Erweiterungen', () => {
    const fixed = list.filter((plugin) => plugin.switch === 'fixed').map(({ id }) => id)
    expect(fixed).toEqual(['git', ...Object.keys(NAMES)])
    expect(list.slice(-Object.keys(NAMES).length).map(({ id }) => id)).toEqual(Object.keys(NAMES))
  })

  it('ihre Kennungen gelten als spät vergeben (`lackedBy`)', () => {
    expect(LATE_RESERVED).toEqual(Object.keys(NAMES))
  })

  it.each(Object.entries(NAMES))('%s heißt in beiden Sprachen wie im Katalog', (id, [de, en]) => {
    const plugin = byId(id)
    const texts = plugin && messagesOfPlugin(plugin)
    expect(texts && [plugin.title?.(texts.de), plugin.title?.(texts.en)]).toEqual([de, en])
  })

  it.each(HULLS)('%s ist nur Hülle: kein Beitrag, kein Vertrag', (id) => {
    const { id: _id, title: _title, catalog: _catalog, switch: _switch, ...rest } = byId(id) ?? {}
    expect(rest).toEqual({ settings: {}, menuCommands: {}, pages: {}, events: [] })
    expect(withContract.find((plugin) => plugin.id === id)?.contract).toEqual({})
  })

  it('ein gespeichertes „aus“ wirkt für keinen', () => {
    expect(switchedOff(list, Object.fromEntries(HULLS.map((id) => [id, 'off' as const])))).toEqual(
      switchedOff(list, {})
    )
  })
})
