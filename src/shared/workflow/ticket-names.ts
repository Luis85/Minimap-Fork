/**
 * Namen und Nummern von Tickets: Pfad, ID einer Abhängigkeit und Statuswort. Ohne den Leser der Dateien
 * (`markdown.ts`), denn auch der Vertrag und die Oberfläche brauchen nur sie.
 */

/** `NN-slug.md` im Ordner `issues/`. */
export const ISSUE_FILE = /^(\d+)-[^/\\]+\.md$/i

/** Die Nummer mit mindestens zwei Stellen. */
export const pad = (number: string | number): string => String(number).padStart(2, '0')

/**
 * Statt einer Nummer unter den Abhängigkeiten: Der Kopf nennt etwas, woran Start und Schließen hängen, und es lässt sich
 * nicht sicher lesen. Kein Ticket heißt so, also bleibt die Abhängigkeit offen (`openBlockers`).
 */
export const UNREAD_BLOCKER = '?'

/** Zerlegt eine ID aus `blockerId` in Feature (fehlt im selben Feature) und Nummer. */
export function splitBlockerId(id: string): { feature?: string | undefined; number: string } {
  const slash = id.lastIndexOf('/')
  return slash < 0 ? { number: id } : { feature: id.slice(0, slash), number: id.slice(slash + 1) }
}

/**
 * Ein Status, wie er dasteht: Formatierung, das Wort, schließende Formatierung, der Rest. Ein Wort hat Buchstaben jeder
 * Schrift (auch aus mehreren Zeichen), Ziffern, Bindestriche und innen `_` und Apostroph.
 */
const STATUS =
  /^([`*_]*)((?:[\p{L}\p{M}\p{N}\p{Cf}\u2010\u2011-]+(?:(?:_+|['’])[\p{L}\p{M}\p{N}\p{Cf}\u2010\u2011-]+)*)?)[`*_]*(.*)$/su

/** Zerlegt einen Status; nur hier steht, wo sein Wort endet. `before`: die Formatierung vor dem Wort. */
export function statusParts(text: string): { before: string; word: string; rest: string } {
  const [, before = '', word = '', rest = ''] = STATUS.exec(text) ?? []
  return { before, word, rest }
}

/** Das Statuswort vorn, ohne Formatierung: „resolved — siehe unten“ ergibt `resolved`. */
export const statusLineWord = (text: string): string => statusParts(text).word.toLowerCase()

/** Der Teil eines Pfads nach `<root>/<feature>/issues/`. */
export function ticketLocation(path: string): { feature: string; file: string; number: string } | undefined {
  const parts = path.split('/')
  const file = parts.at(-1) ?? ''
  const issues = parts.at(-2)
  const feature = parts.at(-3)
  const number = ISSUE_FILE.exec(file)?.[1]
  if (!feature || issues !== 'issues' || number === undefined) return undefined
  return { feature, file, number: pad(number) }
}

/** Eine Kennung, kein Link, Pfad oder Befehl. Unbekannte Ziele löst erst die Bibliothek auf. */
