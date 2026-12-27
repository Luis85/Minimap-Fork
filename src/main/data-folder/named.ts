/**
 * Nennt ein freier Text einen gesperrten Ort (git/14, agenten-zugriff/65)? Wer Pfade an Leerzeichen trennt, findet
 * keinen Ordner, dessen Pfad selbst welche hat, wie `Library/Application Support/Minimap` auf macOS. Darum sucht dies
 * hier den bekannten Ort im Text statt Pfade zu raten: als vollen Pfad und ab jedem Ordner, von dem aus jemand ihn nennt.
 */
import { percentDecoded } from '../../shared/util/percent-decoded'

interface NamedPlaces {
  /** Volle Pfade des gesperrten Ordners. */
  full: readonly string[]
  /** Derselbe Ordner relativ zu Ordnern, ab denen ein Text ihn nennen kann, mit `/`. */
  entries: readonly string[]
  /** Was darin offen bleibt, relativ zu ihm, mit `/`. */
  open: readonly string[]
}

/** Zeichen, mit denen ein Name weitergeht: `Minimap-alt` ist ein anderer Ordner als `Minimap`. */
const NAME = '\\p{L}\\p{N}_-'
/** Ein Punkt am Ende ist ein Satzzeichen, mitten im Wort gehört er zum Namen. */
const END = `(?![${NAME}]|\\.[${NAME}])`
const START = `(?<![${NAME}])`
/** Der Beginn eines Pfads: am Wortanfang, auch nach dem Vorsatz eines Diffs oder von einem Ordner tiefer aus. */
const FRESH = `(?<=(?:^|[^./~${NAME}])(?:[ab]/|(?:\\.{1,2}/){1,8})?)`

const escaped = (text: string): string => text.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&')

/** Schrägstriche und Leerzeichen einheitlich, auch aus einer Adresse, einer Shell (`\ `) und von Windows, ohne `/./`. */
const spelled = (text: string): string =>
  percentDecoded(text)
    .replaceAll('\\ ', ' ')
    .replaceAll('\\', '/')
    .replace(/\/(?:\.?\/)+/g, '/')
    .replace(/\s/g, ' ')

/** Das Muster für einen relativen Ort: Einer mit Leerzeichen ist unverwechselbar, `daten` allein ist ein Wort. */
function entryPattern(entry: string, end: string): string {
  const place = escaped(entry)
  if (!entry.includes(' ')) return `${FRESH}${place}${entry.includes('/') ? end : `(?=/)${end}`}`
  if (entry.includes('/')) return `${START}${place}${end}`
  return `(?:(?<=/)${place}${end}|${START}${place}(?=/)${end})`
}

/** Die Frage an einen Text; `plain` gleicht an, was das Dateisystem nicht unterscheidet. */
export function namedIn({ full, entries, open }: NamedPlaces, plain: (text: string) => string) {
  const same = (path: string): string => plain(spelled(path))
  // Ein `..` dahinter kann wieder hinausführen.
  const left = open.map((entry) => `(?!/${escaped(same(entry))}${END}(?!.{0,4096}/\\.\\.(?:/|$)))`).join('')
  const end = `${END}${left}`
  const patterns = [
    ...full.map((path) => `${START}${escaped(same(path))}${end}`),
    ...entries.map((entry) => entryPattern(same(entry), end))
  ]
  if (patterns.length === 0) return () => false
  const place = new RegExp(patterns.join('|'), 'u')
  return (text: string): boolean => place.test(same(text))
}
