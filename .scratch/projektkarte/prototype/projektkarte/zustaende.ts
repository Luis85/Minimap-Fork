/**
 * Zustände und Randfälle des Clickdummys der Projektkarte. Die Karte liest erfundene Daten (`daten.ts`), keine Antworten
 * des Vertrags: Den Bereich `project-map.*` gibt es noch nicht (projektkarte/02). Darum ändern Randfälle keine Antworten.
 */
import type { EdgeCase } from '@clickdummy/kit'

export const states: Record<string, string> = {
  uebersicht: 'Übersicht: Ideen und Features mit Zahlen',
  nah: 'Nah: Tickets, Sessions, Worktrees, Pull Requests',
  herkunft: 'Herkunft einer abgezweigten Session (Codex)',
  'braucht-dich': 'Erste Session, die dich braucht',
  liste: 'Liste (Baumtabelle)'
}

/** Was ein Zustand an Ansicht, Zoom und Auswahl setzt. */
export function stateView(
  name: string,
  firstWaiting: string | undefined
): { view: 'map' | 'list'; zoom: 'out' | 'in'; selected: string | undefined } {
  if (name === 'nah') return { view: 'map', zoom: 'in', selected: undefined }
  if (name === 'herkunft') return { view: 'map', zoom: 'in', selected: 's2' }
  if (name === 'braucht-dich') return { view: 'map', zoom: 'in', selected: firstWaiting }
  if (name === 'liste') return { view: 'list', zoom: 'in', selected: undefined }
  return { view: 'map', zoom: 'out', selected: undefined }
}

export const edgeCases: Record<string, EdgeCase> = {
  leer: { label: 'Leerer Ordner (keine Ideen, keine Features)' },
  'lange-namen': { label: 'Sehr lange Namen' }
}

export const hint =
  'Tab führt in die Karte, Pfeile folgen links der Herkunft und rechts den Folgen, hoch und runter in der Spalte; ' +
  'Enter wählt, Esc hebt auf. + und - zoomen, N springt zur nächsten Session, die dich braucht. ' +
  'Die Übersicht unten links springt zu einer Bahn. „Öffnen“ tut im Clickdummy nichts. #last zeigt 24 Features.'
