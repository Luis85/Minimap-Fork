/** Der Reiter „Studio“ der Seitenleiste und seine Dialoge (design-studio/08, Q7, Q8, Q17). */
import type { StudioWriteReason } from '../../studio/model'
import type { StudioFileReason } from '../../studio/prototype-file'
import type { DevUrlReason } from '../../studio/source'

export const studio = {
  heading: 'Prototypen',
  add: 'Prototyp hinzufügen',
  empty: 'Keine Prototypen',
  unset: (count: number) => `Nicht eingerichtet (${count})`,
  noSource: 'ohne Quelle',
  noSession: 'ohne Session',
  openNotes: (count: number) => (count === 1 ? '1 offen' : `${count} offen`),
  newer: 'Mit neuerer Version gespeichert',
  problems: (count: number) => (count === 1 ? '1 Datei fehlerhaft' : `${count} Dateien fehlerhaft`),
  problem: {
    conflicted: 'Konflikt in der Datei',
    'invalid-format': 'Kein gültiges JSON',
    'invalid-fields': 'Ungültige Felder'
  } satisfies Record<StudioFileReason, string>,
  menu: {
    label: (name: string) => `Aktionen für ${name}`,
    plusLabel: 'Prototyp hinzufügen',
    open: 'Öffnen',
    assign: 'Session zuordnen …',
    change: 'Session wechseln …',
    newSession: 'Neue Session …',
    remove: 'Entfernen',
    addDevUrl: 'Dev-URL hinzufügen …',
    create: 'Prototyp erstellen …'
  },
  /** Die rechte Seitenleiste im Studio (design-studio/16). */
  sidebar: {
    noSession: 'Keine Session',
    openInPane: 'Im Feld öffnen'
  },
  remove: {
    title: (name: string) => `„${name}“ entfernen?`,
    action: 'Entfernen'
  },
  devUrl: {
    title: 'Dev-URL hinzufügen',
    name: 'Name',
    address: 'Adresse',
    save: 'Speichern',
    cancel: 'Abbrechen',
    reasons: {
      invalid: 'Keine Adresse mit http oder https',
      'not-loopback': 'Nur localhost oder 127.0.0.1',
      credentials: 'Ohne Name und Kennwort',
      query: 'Ohne Query und Fragment'
    } satisfies Record<DevUrlReason, string>
  },
  assign: {
    title: 'Session zuordnen',
    none: 'Keine Sessions',
    assign: 'Zuordnen',
    cancel: 'Abbrechen'
  },
  start: {
    createName: 'Prototyp',
    prompt: (name: string, source: string) => `Arbeite am Prototyp „${name}“ (${source}).`
  },
  /** „Im Studio öffnen“ im Explorer und am Ticket. */
  openInStudio: 'Im Studio öffnen',
  failed: 'Studio',
  reasons: {
    changed: 'Inzwischen geändert',
    gone: 'Inzwischen gelöscht',
    exists: 'Gibt es schon',
    'newer-version': 'Mit neuerer Version gespeichert',
    locked: 'Gesperrt',
    'invalid-source': 'Quelle abgewiesen',
    other: 'Nicht gespeichert'
  } satisfies Partial<Record<StudioWriteReason, string>> & { other: string }
}

export type StudioMessages = typeof studio
