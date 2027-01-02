/** Was die Projektsuche am Plus findet, erfunden; in der App antwortet die vorhandene Suche (Bereich `suche`) mit denselben Gruppen. */
export type HitKind = 'tickets' | 'files' | 'pages' | 'chats' | 'pulls' | 'contexts'
export interface Hit {
  kind: HitKind
  name: string
  /** Wird auch gefunden, steht aber nicht da. */
  also?: string
}
const all: Hit[] = [
  { kind: 'tickets', name: '#01 Anmeldung prüfen', also: 'login sitzung' },
  { kind: 'tickets', name: '#02 CSV-Export', also: 'bericht download' },
  { kind: 'tickets', name: '#03 Suche beschleunigen' },
  { kind: 'files', name: 'src/export/bericht.ts', also: 'csv' },
  { kind: 'files', name: 'src/anmeldung/sitzung.ts' },
  { kind: 'files', name: 'src/anmeldung/geraet.ts' },
  { kind: 'files', name: 'daten/beispiel.csv' },
  { kind: 'pages', name: 'Aufbau der Berichte', also: 'docs csv export' },
  { kind: 'pages', name: 'Regeln für Anmeldungen' },
  { kind: 'chats', name: 'Sitzungsdauer klären', also: 'anmeldung' },
  { kind: 'chats', name: 'CSV-Export planen' },
  { kind: 'pulls', name: '#12 Anmeldung erneuern' },
  { kind: 'pulls', name: '#14 Export als Datei', also: 'csv' },
  { kind: 'contexts', name: 'Anmeldung erneuern' },
  { kind: 'contexts', name: 'Berichte 2027', also: 'export csv' }
]
export const hitKinds: HitKind[] = ['tickets', 'files', 'pages', 'chats', 'pulls', 'contexts']
/** Alle Wörter müssen vorkommen; je Gruppe höchstens drei, damit jede Art sichtbar bleibt. */
export function search(query: string): { kind: HitKind; hits: Hit[] }[] {
  const words = query.toLocaleLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return []
  const found = all.filter(({ name, also = '' }) => words.every((word) => `${name} ${also}`.toLocaleLowerCase().includes(word)))
  return hitKinds.map((kind) => ({ kind, hits: found.filter((one) => one.kind === kind).slice(0, 3) })).filter(({ hits }) => hits.length)
}
