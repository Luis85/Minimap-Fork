/**
 * Die Roadmap aus der Datei, gelesen in lesen.ts. Die Zahlen sind am 2. Januar 2027 mit
 * `npm run ueberblick -- --json` auf main 43233e774f und dieser Roadmap gerechnet und hier festgehalten.
 */
import { readRoadmap, type Undertaking } from './lesen'
import markdown from './roadmap.md?raw'

export interface Stand {
  /** Spalten Build, Verify und Closed; der Rest ist noch offen. */
  bau: number
  abnahme: number
  fertig: number
  gesamt: number
}
const stand = (gesamt: number, bau: number, abnahme: number, fertig: number): Stand => ({ gesamt, bau, abnahme, fertig })
const zahlen: Record<string, Stand> = {
  'Mehrere Factories vom Handy steuern': stand(131, 6, 68, 1),
  'Erstes Release 0.1.0': stand(45, 0, 18, 2),
  'Minimap rund machen': stand(275, 7, 113, 21),
  'Der ganze Weg am Handy': stand(483, 18, 200, 42),
  'Gebautes abnehmen': stand(3311, 116, 1424, 408),
  'Am Handy weiterarbeiten': stand(413, 5, 174, 41),
  'Minimap gibt Agenten ihre Rechte': stand(12, 0, 0, 0),
  'Der Autopilot übernimmt mehr': stand(42, 1, 25, 4),
  'Agenten und Mensch arbeiten über Minimap zusammen': stand(243, 8, 110, 17),
  'Mehrere Konten je Projekt': stand(30, 0, 20, 3),
  'Studio: von der Idee zum prüfbaren Auftrag': stand(67, 1, 34, 0),
  'Lebendige Whiteboards': stand(35, 0, 5, 0)
}
export const standVon = ({ titel }: Undertaking): Stand | undefined => zahlen[titel]

export const roadmap = readRoadmap(markdown)
export const release = roadmap.find(({ verweise }) => verweise.includes('epic:releasing-and-publishing'))
/** Die Datei hat dafür noch kein Feld; hier aus dem Satz unter „Warum“ abgelesen. */
export const wartetAuf: Record<string, { de: string; en: string }> = {
  'Erstes Release 0.1.0': {
    de: 'Freigabe durch den Besitzer des Hauptprojekts',
    en: 'approval by the owner of the main project'
  }
}

/** Namen statt Kennungen, aus den `spec.md` und `.minimap/workflow.json`. */
const namen: Record<string, string> = {
  'delivery-system': 'Delivery System',
  'releasing-and-publishing': 'Releasing and publishing',
  autopilot: 'Autopilot',
  'agenten-zugriff': 'Agenten sehen und steuern Minimap',
  'remote-control': 'Remote Control',
  'native-pull-requests': 'Pull Requests im Arbeitsstand',
  releases: 'Releases',
  'user-experience': 'User Experience',
  agentenrechte: 'Rechte und Werkzeuge der Agenten',
  'agent-inbox': 'Agent Inbox',
  'agent-driven-interactions': 'Agent Driven Interactions',
  'mehrere-konten': 'Mehrere Konten',
  'studio-ecs': 'Studio für interaktive Produktmodelle',
  'whiteboard-canvas': 'Canvas als Whiteboard',
  testarchitektur: 'Testarchitektur und Leitplanken'
}
export function nameVon(link: string, de: boolean): string {
  if (link === 'alle') return de ? 'Alle Tickets' : 'All tickets'
  if (link === 'bugs') return de ? 'Alle Fehler' : 'All bugs'
  if (link.startsWith('#')) return `Pull Request ${link.slice(1)}`
  const id = link.replace(/^(epic|ohne):/, '')
  const name = namen[id] ?? id
  return link.startsWith('ohne:') ? (de ? `Ohne ${name}` : `Without ${name}`) : name
}
