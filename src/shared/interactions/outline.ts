/**
 * Der Inhalt einer Frage als Zeilen (remote-control/431): für Oberflächen ohne die Bausteine des Rahmens, etwa das Handy.
 * Darin steht, was der Agent für Menschen schrieb, in seiner Reihenfolge; Kennungen, Gestaltung und Zahlen fehlen. Was
 * fehlt, sieht der Nutzer nur am Rechner, und das sagt ihm die Oberfläche.
 */
import { isRecord } from '../util/as-object'

export interface OutlineLine {
  text: string
  /** 0: ein Punkt der Frage; 1: gehört zum Punkt darüber. */
  depth: 0 | 1
}

/** Damit beginnt ein Punkt; das erste davon zählt. */
const HEADS = ['title', 'question', 'label', 'subject', 'name', 'endpoint', 'text', 'requirement', 'service']
/** Steht unter seinem Punkt. */
const DETAILS = [
  ...['description', 'detail', 'summary', 'why', 'hint', 'note', 'comment', 'reason', 'cost', 'goal', 'explanation'],
  ...[
    'steps',
    'expected',
    'actual',
    'result',
    'next',
    'open',
    'owner',
    'recipient',
    'include',
    'exclude',
    'acceptance'
  ],
  ...['impact', 'uncertainty', 'evidence', 'excerpt', 'location', 'before', 'after', 'clients', 'cells', 'sql', 'alt'],
  ...['notes', 'todo', 'revisit']
]
const READABLE = new Set([...HEADS, ...DETAILS])

const MAX_LINES = 300
const MAX_CHARS = 2_000

const wordsOf = (value: unknown): string[] =>
  (Array.isArray(value) ? value : [value]).flatMap((one) =>
    typeof one === 'string' && one.trim() ? [one.trim().slice(0, MAX_CHARS)] : []
  )

/** Alle Zeilen eines Inhalts; `except` steht schon woanders, etwa als Überschrift. */
export function outlineOf(content: Readonly<Record<string, unknown>>, except: readonly string[] = []): OutlineLine[] {
  const lines: OutlineLine[] = []
  const known = new Set(except)
  const add = (text: string, depth: 0 | 1) => {
    if (!known.has(text)) lines.push({ text, depth })
  }
  function walk(value: unknown): void {
    if (Array.isArray(value)) return value.forEach(walk)
    if (!isRecord(value)) return
    const head = HEADS.find((key) => typeof value[key] === 'string' && value[key].trim())
    if (head) for (const text of wordsOf(value[head])) add(text, 0)
    for (const [key, part] of Object.entries(value)) {
      if (key !== head && READABLE.has(key)) for (const text of wordsOf(part)) add(text, head ? 1 : 0)
      walk(part)
    }
  }
  walk(content)
  return lines.slice(0, MAX_LINES)
}
