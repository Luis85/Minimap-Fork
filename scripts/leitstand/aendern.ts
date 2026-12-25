/**
 * Änderungen an `lauf.json`, als Tabelle: je Befehl die Felder mit Option, Name in der Datei und Wort für die Meldung.
 * Geändert wird das rohe JSON, damit Reihenfolge und unbekannte Felder bleiben. Ob das Ergebnis gültig ist, prüft erst
 * das Schreiben, für die Kommandozeile und für JSON von der Eingabe gleich.
 */
import { asObject, isRecord } from '../../src/shared/util/as-object.ts'
import { Refusal } from './dateien.ts'
import { questionId } from './fragen.ts'

type Raw = Record<string, unknown>
export interface Field {
  /** Name in der Datei. */
  key: string
  /** Das Objekt darin, in dem es steht. */
  in?: string
  label: string
  type?: 'number' | 'list' | 'flag'
}
type Fields = Readonly<Record<string, Field>>

export interface Change {
  usage: string
  what: string
  fields: Fields
  /** Ändert `raw` nach `item` und sagt in einer Zeile, was sich änderte. */
  apply(raw: Raw, item: unknown, now: string): string
}

const LAST_RECENT = 6

function converted(option: string, { key, type }: Field, value: unknown): unknown {
  if (type === 'number' && typeof value === 'string' && value.trim() && !Number.isNaN(Number(value)))
    return Number(value)
  if (type === 'number' && typeof value !== 'number') throw new Refusal(`${option}: erwartet eine Zahl`)
  if (type !== 'list') return value
  const items = typeof value === 'string' ? [value] : value
  // Tickets haben kein Komma im Namen, Sätze schon.
  if (key === 'tickets' && Array.isArray(items))
    return items.flatMap((one) => (typeof one === 'string' ? one.split(/[\s,]+/).filter(Boolean) : [one]))
  if (!Array.isArray(items)) throw new Refusal(`${option}: erwartet eine Liste`)
  return items.filter((one) => one !== '')
}

/** Was der Aufrufer außer den Feldern nennen darf. */
const CONTROL = new Set(['id', 'entfernen', 'zuerst'])
const empty = (value: unknown): boolean => value === '' || value === null || value === undefined

function fieldFor(fields: Fields, option: string): Field {
  const field = fields[option] ?? Object.values(fields).find(({ key }) => key === option)
  if (field) return field
  throw new Refusal(`„${option}“ gibt es hier nicht. Möglich: ${Object.keys(fields).join(', ')}`)
}

/** Setzt die Felder; ein leerer Wert nimmt eines heraus. Die Antwort nennt, was sich wirklich änderte. */
function assign(target: Raw, fields: Fields, item: Raw): string[] {
  return Object.entries(item)
    .filter(([option]) => !CONTROL.has(option))
    .flatMap(([option, value]) => {
      const field = fieldFor(fields, option)
      const { key, label, type } = field
      const holder = field.in ? asObject(target[field.in]) : target
      const before = holder[key]
      const after = empty(value) ? undefined : converted(option, field, value)
      if (JSON.stringify(before) === JSON.stringify(after)) return []
      if (after === undefined) delete holder[key]
      else holder[key] = after
      if (field.in) target[field.in] = holder
      return [type === 'number' ? `${label} ${before ?? 'leer'} → ${after ?? 'leer'}` : label]
    })
}

function listIn(holder: Raw, key: string): unknown[] {
  if (Array.isArray(holder[key])) return holder[key]
  const list: unknown[] = []
  holder[key] = list
  return list
}

const sentence = (subject: string, done: string, changed: readonly string[]): string =>
  changed.length ? `${subject} ${done}: ${changed.join(', ')}.` : `${subject} unverändert.`

interface Place {
  list: unknown[]
  /** Platz des Eintrags, -1, wenn es ihn noch nicht gibt. */
  at: number
  /** Womit ein neuer Eintrag beginnt. */
  fresh: Raw
  subject: string
}

/** Legt einen Eintrag einer Liste an, ändert, verschiebt oder entfernt ihn. */
function change({ list, at, fresh, subject }: Place, fields: Fields, item: Raw): string {
  const known = at >= 0
  if (item['entfernen']) {
    if (!known) throw new Refusal(`${subject} gibt es nicht.`)
    list.splice(at, 1)
    return `${subject} entfernt.`
  }
  const target = known ? asObject(list[at]) : fresh
  const changed = assign(target, fields, item)
  if (!known) list.push(target)
  const moved = !!item['zuerst'] && list.indexOf(target) > 0
  if (moved) list.unshift(...list.splice(list.indexOf(target), 1))
  return sentence(subject, known ? 'geändert' : 'angelegt', moved ? [...changed, 'steht jetzt vorn'] : changed)
}

function idOf(item: Raw, command: string): string {
  const id = item['id']
  if (typeof id === 'string' && id.trim()) return id.trim()
  throw new Refusal(`${command}: Die Kennung (id) fehlt.`)
}

/** Ein Befehl für die Einträge einer Liste, gefunden nach ihrer Kennung. */
const listChange = (
  command: string,
  word: string,
  key: string,
  what: string,
  fields: Fields,
  after: (target: Raw, now: string) => void = () => {}
): Change => ({
  usage: `${command} <id>`,
  what,
  fields,
  apply(raw, item, now) {
    const values = asObject(item)
    const id = key === 'questions' ? questionId({ id: idOf(values, command) }) : idOf(values, command)
    const list = listIn(raw, key)
    const same = (one: unknown): boolean =>
      isRecord(one) && (key === 'questions' ? questionId(one) === id : one['id'] === id)
    const line = change({ list, at: list.findIndex(same), fresh: { id }, subject: `${word} „${id}“` }, fields, values)
    const target = list.find(same)
    if (isRecord(target)) after(target, now)
    return line
  }
})

/** Eine Kennung oder die Nummer ab 1. */
const placeOf = (list: readonly unknown[], name: string): number => {
  const byId = list.findIndex((one) => asObject(one)['id'] === name)
  return byId < 0 && /^\d+$/.test(name) && Number(name) <= list.length ? Number(name) - 1 : byId
}

/** Woraus `zaehlen` rechnet, an einem Strang wie an einem Meilenstein. */
const ticketFields: Fields = {
  tickets: { key: 'tickets', label: 'Tickets', type: 'list' },
  stand: { key: 'stand', label: 'Stand-Branch' }
}

const milestone: Change = {
  usage: 'meilenstein <strang>/<nummer oder id>',
  what: 'Meilenstein eines Strangs anlegen, umbenennen oder mit Zahlen versehen; mit Tickets rechnet „zaehlen“ die Zahlen',
  fields: {
    titel: { key: 'title', label: 'Titel' },
    gesamt: { key: 'total', label: 'gesamt', type: 'number' },
    gebaut: { key: 'built', label: 'gebaut', type: 'number' },
    belegt: { key: 'proven', label: 'belegt', type: 'number' },
    uebertragen: { key: 'delivered', label: 'im Hauptprojekt', type: 'number' },
    ...ticketFields
  },
  apply(raw, item) {
    const values = asObject(item)
    const id = idOf(values, 'meilenstein')
    const slash = id.lastIndexOf('/')
    const [strandName, name] = [id.slice(0, Math.max(slash, 0)), id.slice(slash + 1)]
    const strands = listIn(raw, 'strands')
    const strand = strands[placeOf(strands, strandName)]
    if (!isRecord(strand)) throw new Refusal(`Den Strang „${strandName}“ gibt es nicht. Aufruf: ${milestone.usage}`)
    const list = listIn(strand, 'milestones')
    const fresh = /^\d+$/.test(name) ? {} : { id: name }
    return change({ list, at: placeOf(list, name), fresh, subject: `Meilenstein „${id}“` }, milestone.fields, values)
  }
}

/** Ein Befehl für ein einzelnes Objekt: das Vorhaben selbst, die Kurzfassung, die Kosten. */
const partChange = (
  usage: string,
  what: string,
  subject: string,
  fields: Fields,
  target: (raw: Raw, now: string) => Raw
): Change => ({
  usage,
  what,
  fields,
  apply: (raw, item, now) => sentence(subject, 'geändert', assign(target(raw, now), fields, asObject(item)))
})

function part(raw: Raw, key: string): Raw {
  const held = raw[key]
  if (isRecord(held)) return held
  const fresh: Raw = {}
  raw[key] = fresh
  return fresh
}

/** Eigene Angaben eines Fachbereichs ohne Branch gelten ab jetzt. */
const stampOwn = (target: Raw, now: string): void => {
  if (!target['branch']) target['updated'] = now
}

/** Jeder Befehl, der `lauf.json` ändert, in der Reihenfolge, in der `aendern` sie anwendet. */
export const CHANGES: Readonly<Record<string, Change>> = {
  vorhaben: partChange(
    'vorhaben',
    'Titel, Ziel, Adresse der Seite, Branches und Tempo (weiter, abschliessen, anhalten) des Vorhabens',
    'Vorhaben',
    {
      titel: { key: 'title', label: 'Titel' },
      ziel: { key: 'goal', label: 'Ziel' },
      seite: { key: 'page', label: 'Adresse der Seite' },
      stand: { key: 'stand', label: 'Stand-Branch' },
      haupt: { key: 'main', label: 'Haupt-Branch' },
      tempo: { key: 'pace', label: 'Tempo' }
    },
    (raw) => raw
  ),
  kurz: partChange(
    'kurz',
    'Kurzfassung: Schlagzeile, wo wir stehen, wo es hakt; gilt ab jetzt als aktuell',
    'Kurzfassung',
    {
      schlagzeile: { key: 'headline', label: 'Schlagzeile' },
      wo: { key: 'where', label: 'wo wir stehen', type: 'list' },
      hakt: { key: 'stuck', label: 'wo es hakt', type: 'list' }
    },
    (raw, now) => Object.assign(part(raw, 'summary'), { updated: now })
  ),
  frage: listChange('frage', 'Frage', 'questions', 'Frage an den Nutzer anlegen, ändern, beantworten oder entfernen', {
    text: { key: 'text', label: 'Text' },
    kurz: { key: 'short', label: 'Kurzform' },
    empfehlung: { key: 'recommendation', label: 'Empfehlung' },
    warum: { key: 'why', label: 'Warum' },
    'haelt-auf': { key: 'blocks', label: 'Hält auf' },
    antwort: { key: 'answer', label: 'Antwort' },
    wortlaut: { key: 'asks', label: 'Wortlaut des Fachbereichs' }
  }),
  strang: listChange('strang', 'Strang', 'strands', 'Strang des Vorhabens anlegen, umbenennen oder entfernen', {
    titel: { key: 'title', label: 'Titel' },
    nutzen: { key: 'benefit', label: 'Nutzen' },
    ...ticketFields,
    'als-naechstes': { key: 'next', in: 'metrics', label: 'was als Nächstes frei wird' }
  }),
  meilenstein: milestone,
  fachbereich: listChange(
    'fachbereich',
    'Fachbereich',
    'departments',
    'Fachbereich anlegen: mit Branch und Laufdatei oder mit eigenen Angaben',
    {
      titel: { key: 'title', label: 'Titel' },
      branch: { key: 'branch', label: 'Branch' },
      datei: { key: 'file', label: 'Laufdatei' },
      zustand: { key: 'state', label: 'Zustand' },
      tut: { key: 'doing', label: 'was er tut' },
      sitzung: { key: 'session', label: 'Sitzung' }
    },
    stampOwn
  ),
  paket: listChange('paket', 'Paket', 'packages', 'Paket mit Titel und Nutzen anlegen, ändern oder entfernen', {
    titel: { key: 'title', label: 'Titel' },
    nutzen: { key: 'benefit', label: 'Nutzen' },
    begonnen: { key: 'started', label: 'begonnen', type: 'flag' },
    commit: { key: 'commit', label: 'Commit' },
    tickets: { key: 'tickets', label: 'Tickets', type: 'list' }
  }),
  geschafft: {
    usage: 'geschafft "<satz>" …',
    what: `Zuletzt geschafft: neue Sätze stehen vorn, die neuesten ${LAST_RECENT} bleiben`,
    fields: {},
    apply(raw, item) {
      const added = (Array.isArray(item) ? item : [item]).filter((one) => typeof one === 'string' && one.trim())
      if (!added.length) throw new Refusal('geschafft: Es fehlt ein Satz.')
      const kept = listIn(raw, 'recent').filter((one) => !added.includes(one))
      raw['recent'] = [...added, ...kept].slice(0, LAST_RECENT)
      return `Zuletzt geschafft: ${added.length} vorn angefügt.`
    }
  },
  kosten: partChange(
    'kosten <usd>',
    'Verbrauch bisher in US-Dollar',
    'Kosten',
    { usd: { key: 'usd', label: 'USD', type: 'number' }, hinweis: { key: 'note', label: 'Hinweis' } },
    (raw) => part(raw, 'cost')
  )
}

/** Mehrere Änderungen auf einmal: `{ "kurz": {…}, "frage": [{ "id": …, … }], "geschafft": ["…"] }`. */
export function applyAll(raw: Raw, changes: unknown, now: string): string[] {
  if (!isRecord(changes)) throw new Refusal('Erwartet ein JSON-Objekt mit Befehlen als Feldern, etwa {"kurz": {…}}.')
  const unknown = Object.keys(changes).find((name) => !Object.hasOwn(CHANGES, name))
  if (unknown) throw new Refusal(`„${unknown}“ gibt es hier nicht. Möglich: ${Object.keys(CHANGES).join(', ')}`)
  return Object.entries(CHANGES).flatMap(([name, { apply }]) => {
    if (!Object.hasOwn(changes, name)) return []
    const value = changes[name]
    const items = Array.isArray(value) && name !== 'geschafft' ? value : [value]
    return items.map((item) => apply(raw, item, now))
  })
}
