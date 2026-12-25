/** Zustände und Randfälle des Clickdummys; die Daten dazu baut modell.ts, weil es die Skills in der App noch nicht gibt. */
import type { EdgeCase } from '@clickdummy/kit'

/** Zustände mit ihrer Beschriftung im Panel; der erste gilt ohne Hash. */
export const states: Record<string, string> = {
  uebersicht: 'Übersicht',
  'braucht-arbeit': 'Übersicht, nur was Arbeit braucht',
  neu: 'Neuer Skill',
  editor: 'Editor mit Notizen',
  verweis: 'Verweis einfügen',
  freigabe: 'Freigabe hinzufügen',
  vorschau: 'Speichern mit geänderten Freigaben',
  abweichend: 'Zwei Fassungen weichen ab',
  'aus-workflow': 'Skill aus einem Workflow',
  loeschen: 'Skill löschen',
  session: 'Session',
  notiz: 'Notiz aus der Session'
}

export const edgeCases: Record<string, EdgeCase> = {
  leer: { label: 'Noch keine Skills' },
  'lange-namen': { label: 'Sehr lange Namen' }
}

/** Wie man durchklickt; steht im Panel „Prototyp“, nicht in der App. */
export const hint =
  'Der Kreislauf: Zustand „Session“, dort ⋯ › „Notiz zum Skill …“, speichern, dann „Übersicht“: Die Notiz steht am Skill. ' +
  'Skill öffnen, Text ändern, Notiz erledigen, speichern. Geschrieben wird nichts.'
