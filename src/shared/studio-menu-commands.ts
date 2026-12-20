/**
 * Die Menüs des Reiters „Studio“ im Register (`commands.ts`, design-studio/08):
 * das Menü ⋯ eines Prototyps und das Plus über der Liste (Q8, Q17).
 */
import type { Group } from './command-types'

/** Was das Menü eines Prototyps weiß. */
interface StudioMenuState {
  /** Fassung 1, gültig: Ändern und Löschen gehen. Eine neuere Fassung ist nur lesbar. */
  editable: boolean
  /** Eine Session ist zugeordnet: „Session wechseln …“ statt „Session zuordnen …“. */
  hasSession: boolean
  /**
   * Die Entscheidungen laufen und der Prototyp hat eine Datei als Quelle (agent-driven-interactions/20): „Zur
   * Entscheidung stellen …“ steht im Menü; mit Session ist es wählbar. Fehlt: kein Eintrag.
   */
  offer?: boolean | undefined
}

export const studioMenuCommands = {
  'studio-open': { title: (m) => m.studio.menu.open },
  'studio-assign': {
    title: (m, s) => (s.hasSession ? m.studio.menu.change : m.studio.menu.assign),
    enabled: (s) => s.editable,
    reason: (m, s) => (s.editable ? undefined : m.studio.newer)
  },
  'studio-new-session': {
    title: (m) => m.studio.menu.newSession,
    enabled: (s) => s.editable,
    reason: (m, s) => (s.editable ? undefined : m.studio.newer)
  },
  'studio-offer': {
    title: (m) => m.studioExchange.offer,
    visible: (s) => !!s.offer,
    enabled: (s) => s.editable && s.hasSession
  },
  'studio-remove': {
    title: (m) => m.studio.menu.remove,
    enabled: (s) => s.editable,
    reason: (m, s) => (s.editable ? undefined : m.studio.newer),
    section: 'remove',
    danger: true
  }
} as const satisfies Group<string, StudioMenuState>

export type StudioMenuCommandId = keyof typeof studioMenuCommands

/** Das Plus über der Liste. */
export const studioAddCommands = {
  'studio-add-dev-url': { title: (m) => m.studio.menu.addDevUrl },
  'studio-create': { title: (m) => m.studio.menu.create }
} as const satisfies Group<string, void>

export type StudioAddCommandId = keyof typeof studioAddCommands
