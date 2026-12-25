/**
 * Ändert einzelne Werte im YAML-Kopf einer fremden Datei und lässt den übrigen Text Zeichen für Zeichen stehen. Das
 * ganze Dokument neu zu schreiben (`toString` von `yaml`) hielt den Hauptprozess auf: Je Umbruch rückt es um die ganze
 * Tiefe ein, und in gefalteten Texten sucht es je Leerzeile bis zum Ende. Hier geht nur durch `yaml`, was Minimap
 * selbst setzt. Gelesen wird mit `yaml-head.ts`. Rein, ohne Node und ohne Texte.
 */
import { Document, isMap, isNode, isScalar, Scalar, stringify, type Pair, type Range, type YAMLMap } from 'yaml'
import { splitHead } from './frontmatter'
import { isRecord } from './util/as-object'
import { MAX_HEAD, readYamlHead } from './yaml-head'

type Data = Record<string, unknown>
type YamlHead = Pick<NonNullable<ReturnType<typeof readYamlHead>>, 'document' | 'data' | 'skipped'>

interface PatchOptions extends Pick<NonNullable<Parameters<typeof readYamlHead>[1]>, 'ignore' | 'maxLength'> {
  /** Ab welcher Breite `yaml` einen gesetzten Text umbricht; ohne Angabe nie. */
  lineWidth?: number
  /**
   * Ein geänderter Wert steht neu in der Schreibweise von `yaml`, ohne den Kommentar dahinter. Sonst behält er
   * Anführungszeichen und Kommentar.
   */
  restyle?: boolean
}

type Style = Required<Pick<PatchOptions, 'lineWidth' | 'restyle'>>

/** `text` ersetzt die Zeichen von `from` bis vor `to`. */
interface Edit {
  from: number
  to: number
  text: string
  /** Der Eintrag davor, wenn er keinen Wert hat: Was hinter ihm übergangen wurde, stünde sonst vor dem neuen. */
  behind?: number
}

/** Wo ein Eintrag steht: sein Schlüssel ab `from`, sein Wert von `start` bis `to`, mit Kommentar dahinter bis `end`. */
interface Place {
  /** `undefined`, wenn der Schlüssel kein Text ist; so einen setzt Minimap nie. */
  key: string | undefined
  value: unknown
  from: number
  start: number
  to: number
  end: number
}

const same = (a: unknown, b: unknown): boolean => a === b || JSON.stringify(a) === JSON.stringify(b)
const rangeOf = (node: unknown): Range | undefined => (isNode(node) ? (node.range ?? undefined) : undefined)

/** Ein Eintrag als YAML; in `{…}` in einer Zeile. */
function entryText(key: string, value: unknown, flow: boolean, lineWidth: number): string {
  if (!flow) return stringify({ [key]: value }, { lineWidth, aliasDuplicateObjects: false }).replace(/\n$/, '')
  const document = new Document({ [key]: value }, { aliasDuplicateObjects: false })
  if (isMap(document.contents)) document.contents.flow = true
  return document.toString({ lineWidth: 0, flowCollectionPadding: false }).trim().slice(1, -1)
}

/**
 * Ein neuer einfacher Wert in der Schreibweise des alten: Die Anführungszeichen bleiben, wie der Nutzer sie setzt.
 * `undefined`, wenn einer der beiden eine Liste oder ein Abschnitt ist.
 */
function scalarLike(old: unknown, value: unknown): Scalar | undefined {
  if (!isScalar(old) || (typeof value === 'object' && value !== null)) return undefined
  const scalar = new Scalar(value)
  if (old.type) scalar.type = old.type
  return scalar
}

function placeOf({ key, value }: Pair): Place {
  const [from, keyEnd] = rangeOf(key) ?? [0, 0]
  const [start, to, end] = rangeOf(value) ?? [keyEnd, keyEnd, keyEnd]
  return { key: isScalar(key) && typeof key.value === 'string' ? key.value : undefined, value, from, start, to, end }
}

/** Ändert die Einträge eines Abschnitts. `text` ist der Kopf, auf den die Stellen der Knoten zeigen. */
class MapPatch {
  private readonly text: string
  private readonly map: YAMLMap | undefined
  private readonly style: Style
  private readonly flow: boolean
  private readonly places: Place[]
  private readonly indent: string

  constructor(text: string, map: YAMLMap | undefined, style: Style) {
    this.text = text
    this.map = map
    this.style = style
    this.flow = Boolean(map?.flow)
    this.places = (map?.items ?? []).map((pair) => this.explicit(placeOf(pair)))
    // Vor dem ersten Schlüssel kann auch ein Anker, ein Tag oder `?` stehen.
    this.indent = this.flow ? '' : /^ */.exec(text.slice(this.lineStart(this.places[0]?.from ?? 0)))![0]
  }

  /** Was sich ändert, damit aus `before` `after` wird. Ein Wert `undefined` entfernt seinen Schlüssel. */
  edits(before: Data, after: Data): Edit[] {
    const changed = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter(
      (key) => !same(before[key], after[key])
    )
    const added: string[] = []
    const edits = changed.flatMap((key) => {
      const at = this.places.findIndex((place) => place.key === key)
      if (at >= 0) return this.change(at, before[key], after[key])
      added.push(this.entry(key, after[key]))
      return []
    })
    return added.length ? [...edits, this.insertion(added, after)] : edits
  }

  /** Ein Schlüssel hinter `?` beginnt damit; sonst stünde sein neuer Eintrag im Schlüssel. */
  private explicit(place: Place): Place {
    const before = /\?\s+$/.exec(this.text.slice(this.lineStart(place.from), place.from))
    return before && !this.flow ? { ...place, from: place.from - before[0].length } : place
  }

  private lineStart(at: number): number {
    return this.text.lastIndexOf('\n', at - 1) + 1
  }

  /** Der Anfang der Zeile nach dem Eintrag. */
  private lineAfter({ end }: Place): number {
    if (this.text[end - 1] === '\n') return end
    return this.text.indexOf('\n', end) + 1 || this.text.length
  }

  private entry(key: string, value: unknown): string {
    return entryText(key, value, this.flow, this.style.lineWidth).replace(/\n(?!\n)/g, `\n${this.indent}`)
  }

  private change(at: number, before: unknown, after: unknown): Edit[] {
    const place = this.places[at]!
    const { value } = place
    if (after === undefined) return [this.removal(at)]
    if (isMap(value) && isRecord(before) && isRecord(after))
      return new MapPatch(this.text, value, this.style).edits(before, after)
    return [this.replacement(place, after)]
  }

  /** Ein einfacher Wert weicht an seiner Stelle, jeder andere und ein leerer samt Schlüssel. */
  private replacement({ key = '', value, from, start, to, end }: Place, after: unknown): Edit {
    const scalar = this.style.restyle ? undefined : scalarLike(value, after)
    const at = scalar && start < to ? start : from
    const old = this.text.slice(at, scalar ? to : end)
    // Der Umbruch am Ende bleibt, und nach `name:` ohne Wert der Platz vor einem Kommentar.
    const replaced = start < to ? old.replace(/\r?\n$/, '') : old.trimEnd()
    const text = this.entry(key, scalar ?? after)
    return { from: at, to: at + replaced.length, text: at === from ? text : text.slice(`${key}: `.length) }
  }

  private removal(at: number): Edit {
    const place = this.places[at]!
    if (!this.flow) return { from: this.lineStart(place.from), to: this.lineAfter(place), text: '' }
    return { from: place.from, to: this.places[at + 1]?.from ?? this.closing(), text: '' }
  }

  private closing(): number {
    return (this.map?.range?.[1] ?? 1) - 1
  }

  /** Neue Einträge hinter dem letzten; er kann im selben Zug wegfallen. */
  private insertion(added: string[], after: Data): Edit {
    const last = this.places.at(-1)
    if (this.flow) {
      const stays = last && !(last.key !== undefined && after[last.key] === undefined)
      const at = stays ? last.to : this.closing()
      return { from: at, to: at, text: (stays ? ', ' : '') + added.join(', ') }
    }
    const at = last ? this.lineAfter(last) : this.text.length
    const text = added.map((entry) => `${this.indent}${entry}\n`).join('')
    return { from: at, to: at, text, ...(last && last.start === last.to && { behind: last.from }) }
  }
}

function applied(text: string, edits: readonly Edit[]): string {
  let at = 0
  let out = ''
  for (const edit of edits.toSorted((a, b) => a.from - b.from)) {
    out += text.slice(at, edit.from) + edit.text
    at = edit.to
  }
  return out + text.slice(at)
}

/**
 * Der Text der Datei, deren Kopf `head` jetzt die Daten `after` trägt: Nur was sich gegen `head.data` unterscheidet,
 * wird ersetzt, ein Wert `undefined` entfernt seinen Schlüssel, neue Schlüssel stehen am Ende ihres Abschnitts.
 * `undefined`, wenn der Kopf kein Abschnitt ist, sich danach nicht genau so wieder liest (etwa über `maxLength`) oder
 * die Änderung über etwas geht, das der Leser ohne Meldung überging (`skipped`). Schlüssel und Zahlen, die `data` nur
 * anders nennt (`1.10`), bleiben im Text und halten nicht auf.
 */
export function patchYamlHead(
  source: string,
  head: YamlHead,
  after: Data,
  { lineWidth = 0, restyle = false, ...reading }: PatchOptions = {}
): string | undefined {
  const { contents } = head.document
  const yaml = splitHead(source)?.yaml
  if (yaml === undefined || (contents !== null && !isMap(contents))) return undefined
  const start = source.indexOf('\n') + 1
  const eol = /^\r?\n/.exec(source.slice(start + yaml.length, start + yaml.length + 2))?.[0] ?? ''
  // Mit dem Umbruch vor der Schlusslinie: So endet jeder Eintrag mit seiner Zeile.
  const text = yaml + eol
  const patch = new MapPatch(text, contents ?? undefined, { lineWidth, restyle })
  const edits = patch.edits(isRecord(head.data) ? head.data : {}, after)
  if (!edits.length) return source
  if (edits.some(({ from, to, behind = from }) => head.skipped.some((at) => behind <= at && at < to))) return undefined
  const crlf = source[start - 2] === '\r'
  const own = crlf ? edits.map((edit) => ({ ...edit, text: edit.text.replace(/\n/g, '\r\n') })) : edits
  const written = source.slice(0, start) + applied(text, own) + source.slice(start + text.length)
  const reread = readYamlHead(splitHead(written)?.yaml ?? '', reading)
  return reread && same(reread.data, after) ? written : undefined
}

/** Tiefer verschachtelte Daten schreibt Minimap nicht neu. Die Köpfe dieses Repositorys sind höchstens vier Ebenen tief. */
const MAX_DEPTH = 64

const childrenOf = (value: unknown): readonly unknown[] =>
  Array.isArray(value) ? value : isRecord(value) ? Object.values(value) : []

/** Mindestens so viele Zeichen belegt ein Wert auf dieser Ebene: Jede seiner Zeilen ist um die ganze Tiefe eingerückt. */
function leastLength(value: unknown, indent: number): number {
  if (typeof value !== 'string') return childrenOf(value).length ? 0 : indent
  return value.length + indent * (1 + (value.match(/\n+/g)?.length ?? 0))
}

/**
 * Ob sich gelesene Daten ganz neu als YAML schreiben lassen (`stringify` mit `lineWidth: 0`), ohne aufzuhalten oder zu
 * werfen: höchstens `MAX_DEPTH` Ebenen und geschätzt nicht länger, als der Leser einen Kopf nimmt. Für Schreiber, die
 * keinen Text zum Ändern haben, sonst gilt `patchYamlHead`. Ebene für Ebene, damit die Tiefe den Stapel nicht belastet.
 */
export function canRewriteYaml(data: unknown): boolean {
  let level: readonly unknown[] = [data]
  let length = 0
  for (let depth = 0; level.length; depth++) {
    const indent = 2 * Math.max(0, depth - 1)
    for (const value of level) length += leastLength(value, indent)
    if (depth > MAX_DEPTH || length > MAX_HEAD) return false
    level = level.flatMap(childrenOf)
  }
  return true
}
