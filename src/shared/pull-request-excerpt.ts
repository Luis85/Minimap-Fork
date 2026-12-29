/**
 * Das Zitat aus einem Diff in der Notiz eines Pull Requests: Das Fenster schreibt es (`PrExcerpt.vue`), und wer die
 * Notiz einem anderen als dem Besitzer gibt, liest daraus, aus welcher Datei es stammt (agenten-zugriff/73).
 *
 * Darüber stehen beide Namen wie im Diff, `--- a/<alt>` und `+++ b/<neu> · <Zeile>`. Vor dem 27. Dezember 2026 fehlte
 * der alte; ob die Datei umbenannt war, sagt so ein Zitat nicht.
 */
import { unquoted } from './git/quoted-path'

const MAX_EXCERPT = 4000

/** Die Auswahl von `start` bis `end` mit den Namen ihrer Datei; ohne `git diff` (Liste von GitHub) steht dort keiner. */
export function excerptAt(diff: string, start: number, end: number): string {
  const before = diff.slice(0, start)
  // Inhalt beginnt im Diff immer mit einem Zeichen davor: Nur diese Zeile beginnt eine Datei.
  const part = before.split(/^(?=diff --git )/m).at(-1) ?? ''
  const rows = part.startsWith('diff --git ') ? part.split('\n') : []
  const first = rows.findIndex((row) => row.startsWith('@@ '))
  // Beginnt die Auswahl mit dem ersten Abschnitt, ist der Kopf davor schon ganz; beginnt sie im Kopf, steht die Datei nicht fest.
  const head = rows.slice(
    0,
    first === -1 && before.endsWith('\n') && diff.startsWith('@@ ', start) ? rows.length : Math.max(first, 0)
  )
  const named = (side: string) => head.find((row) => row.startsWith(side))
  const former = named('--- ')
  const names = `${former === undefined ? '' : `${former}\n`}${named('+++ ') ?? ''} · ${before.split('\n').length}`
  return `${names}\n${diff.slice(start, end)}`.slice(0, MAX_EXCERPT)
}

/** Der Pfad hinter `a/` oder `b/`; `undefined` ohne diesen Vorsatz. */
function pathOf(name: string, side: 'a/' | 'b/'): string | undefined {
  const path = unquoted(name)
  return path.startsWith(side) ? path.slice(2) : undefined
}

interface QuotedLines {
  path: string
  /** Der Name davor, auch wenn er gleich blieb; `null` bei einer neuen Datei, `undefined`, wenn das Zitat ihn nicht nennt. */
  former: string | null | undefined
  rows: string[]
}

/** Zerlegt ein Zitat; `undefined`, wenn seine Datei nicht feststeht. */
export function quotedLines(excerpt: string): QuotedLines | undefined {
  const [first = '', ...rest] = excerpt.split('\n')
  const isNamed = first.startsWith('--- ')
  const [head = '', ...rows] = isNamed ? rest : [first, ...rest]
  const name = /^\+\+\+ (.+) · \d+$/.exec(head)?.[1]
  const path = name && pathOf(name, 'b/')
  if (!path) return undefined
  if (!isNamed) return { path, former: undefined, rows }
  const old = first.slice('--- '.length)
  const former = old === '/dev/null' ? null : pathOf(old, 'a/')
  return former === undefined ? undefined : { path, former, rows }
}
