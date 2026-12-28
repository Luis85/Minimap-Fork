/**
 * Eine Rückfrage je Erweiterung über alle Umgebungsfenster (oberflaechen-architektur/23). Erst die Felder, dann
 * laufende Arbeit, dann speichern. Verwerfen darf ein Fenster erst, wenn die Einstellung das Abschalten annimmt.
 */
import { messages } from '../../../shared/i18n/current'
import { corePlugins } from '../../../shared/plugins'
import { stoppingWith } from '../../../shared/plugins/order'
import type { SettingValue } from '../../../shared/settings'
import type { ScopeOf } from '../../page/connection-scope'
import { windowQuestions } from '../../page/window-question'
import type { WindowConnection } from '../../ports/connection'
import type { DialogHost } from '../../ports/host-dialog'
import type { WindowRegistry } from '../../ports/window-registry'
import type { Quit } from '../../quit'
import type { Settings } from '../../settings'
import type { PluginContributions } from './contributions'
import { switchOffRound } from './switch-off-round'

interface SwitchOffParts {
  registry: Pick<WindowRegistry, 'environmentPages' | 'focusPage'>
  scopes: { scopeOf: ScopeOf }
  dialog: Pick<DialogHost, 'message'>
  contributions?: Pick<PluginContributions, 'runningWorkOf'> | undefined
  quit: Pick<Quit, 'askSwitchOff'>
  settings?: Pick<Settings, 'get'>
}

type Switches = SettingValue<'pluginSwitches'>

/** Auch ein inzwischen woanders gesetzter Schalter muss seinen aktuellen Wert behalten. */
function onlyDisables(id: string, before: Switches, after: Switches): boolean {
  if (before[id] === 'off' || after[id] !== 'off') return false
  const expected = { ...before, [id]: 'off' }
  return (
    Object.keys(after).length === Object.keys(expected).length &&
    Object.keys(expected).every((key) => Object.hasOwn(after, key) && after[key] === expected[key])
  )
}

function nameOf(id: string): string {
  return corePlugins.find((plugin) => plugin.id === id)?.title?.(messages()) ?? id
}

/** Wegfall ist erlaubt. Die Zusage gilt je Erweiterung und je Vorkommen des gemeldeten Satzes genau einmal. */
function covered(before: readonly string[], now: readonly string[]): boolean {
  const remaining = [...before]
  for (const item of now) {
    const index = remaining.indexOf(item)
    if (index < 0) return false
    remaining.splice(index, 1)
  }
  return true
}

export function createSwitchOff({ registry, scopes, dialog, contributions, quit, settings }: SwitchOffParts) {
  const questions = windowQuestions<boolean | 'closed'>('closed')
  const rounds = new Map<string, ReturnType<typeof switchOffRound>>()

  /** Nur laufende Bereiche tragen Arbeit bei. Auch ein leerer Beitrag kann bis zur Annahme noch Arbeit melden. */
  async function askWork(
    id: string,
    ids: readonly string[],
    sender: WindowConnection
  ): Promise<false | (() => boolean)> {
    const read = (key: string) => [...(contributions?.runningWorkOf(key) ?? [])]
    const approved = ids.map((key) => ({ key, items: read(key) }))
    const work = approved.flatMap(({ key, items }) =>
      key === id ? items : items.map((item) => `${nameOf(key)} · ${item}`)
    )
    if (work.length) {
      const host = { dialog, scopeOf: scopes.scopeOf, windows: registry }
      if (!(await quit.askSwitchOff(sender, nameOf(id), work, host))) return false
    }
    return () =>
      approved.every((entry) => {
        const now = read(entry.key)
        if (!covered(entry.items, now)) return false
        entry.items = now
        return true
      })
  }

  return {
    /** Eine Freigabe mit Nummer gilt nur für den nächsten passenden Aufruf von `settings.set`. */
    async mayDisable(id: string, sender: WindowConnection): Promise<boolean | { round: number }> {
      if (rounds.has(id)) return false
      try {
        const ids = corePlugins.some((plugin) => plugin.id === id) ? stoppingWith(corePlugins, id) : [id]
        if (!ids.length) return false
        const round = switchOffRound(id, sender, registry, scopes.scopeOf, questions, () => rounds.delete(id))
        rounds.set(id, round)
        return await round.prepare(() => askWork(id, ids, sender))
      } catch {
        return false
      }
    },
    /** Nur das gefragte Fenster darf antworten. Ein Nein zur ersten Frage widerruft auch eine erteilte Freigabe. */
    panesAnswered(requestId: number, allowed: boolean, sender: WindowConnection, phase?: 'waiting' | 'prepared'): void {
      for (const round of rounds.values()) round.answer(requestId, allowed, sender, phase)
    },
    /** `accepted` meldet die Annahme der Einstellung noch vor ihren Hörern. Ohne diesen Aufruf bleibt alles offen. */
    commit(
      round: number,
      sender: WindowConnection,
      value: Switches,
      apply: (accepted: () => void, plugin: string) => void
    ): void {
      for (const [id, attempt] of rounds) {
        if (!attempt.take(round, sender)) continue
        try {
          if (settings && onlyDisables(id, settings.get('pluginSwitches'), value) && attempt.current()) {
            apply(() => attempt.end('finish'), id)
          }
        } finally {
          attempt.end('abort')
        }
        return
      }
    }
  }
}

export type SwitchOff = ReturnType<typeof createSwitchOff>
