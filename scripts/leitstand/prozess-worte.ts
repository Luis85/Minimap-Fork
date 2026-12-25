/**
 * Alle Texte zum Prozess als Vorlagen. Zahlen, Dauern und Zeitpunkte schreibt dieses Modul selbst, damit Sprache und
 * Zeitzone des Rechners nichts daran ändern. Wo die Seite den Nutzer mit „du“ anspricht, hat der Bericht eigene Worte.
 */
import { maskText } from '../../src/shared/util/mask-secrets.ts'
import type { BottleneckId } from './prozess-engpass.ts'
import type { Doubt, MetricId } from './prozess-gesundheit.ts'
import { type Limit, type LimitId, LIMITS, RULES, type Word } from './prozess-schwellen.ts'
import type { Spread, Waiting } from './prozess-spuren.ts'
import type { Gap } from './verlauf.ts'
import { HOUR } from './zahlen.ts'

const MINUTE = 60_000
const DAY = 24 * HOUR

/** Mit geschütztem Leerzeichen: Zahl und Einheit bleiben in einer Zeile. */
const amount = (n: number, unit: string): string => `${n}\u00A0${unit}`
const parted = (whole: number, unit: string, rest: number, small: string): string =>
  [amount(whole, unit), ...(rest ? [amount(rest, small)] : [])].join(' ')

/** `11 Min.`, `1 Std. 53 Min.`, `2 Tage 3 Std.`; angefangene Einheiten zählen nicht. */
export function duration(ms: number): string {
  const minutes = Math.floor(ms / MINUTE)
  if (minutes < 1) return `unter ${amount(1, 'Min.')}`
  if (minutes < 60) return amount(minutes, 'Min.')
  if (ms < DAY) return parted(Math.floor(minutes / 60), 'Std.', minutes % 60, 'Min.')
  const days = Math.floor(ms / DAY)
  return parted(days, days === 1 ? 'Tag' : 'Tage', Math.floor((ms % DAY) / HOUR), 'Std.')
}

/** `25.12.2026, 14:57 UTC` */
export function moment(ms: number): string {
  const [date = '', time = ''] = new Date(ms).toISOString().split('T')
  return `${date.split('-').toReversed().join('.')}, ${time.slice(0, 5)} UTC`
}

const many = (n: number, one: string, more: string): string => `${n} ${n === 1 ? one : more}`
export const packs = (n: number): string => many(n, 'Paket', 'Pakete')
const hours = (n: number): string => duration(n * HOUR)
/** Nach „seit“, „ab“ und „mehr als“: `2 Tagen 3 Std.`, `4 Paketen`. */
export const dative = (text: string): string => text.replace(/(Tage|Pakete)(?=\s|$)/gu, '$1n')

/** Wie lange etwas wartet; ohne Verlauf gibt es keine Dauer. */
export function waitedFor({ since, atLeast }: Waiting, now: number): string {
  if (!atLeast) return duration(now - since)
  return now > since ? `mindestens ${duration(now - since)}` : 'unbekannt lange'
}

/** Median, Spanne und Anzahl; bei wenigen Werten nur die Werte. */
export function spreadText({ values, median }: Spread): string {
  if (!values.length) return 'noch kein Wert'
  if (median === undefined) return `bisher ${values.map(duration).join(' und ')}`
  const [least = 0, most = 0] = [values[0], values.at(-1)]
  return `Median ${duration(median)} aus ${values.length} Werten, von ${duration(least)} bis ${duration(most)}`
}

export const WORDS: Record<Word, string> = {
  läuft: 'Läuft',
  stockt: 'Stockt',
  steht: 'Steht',
  'noch keine Aussage': 'Noch keine Aussage'
}

export const DOUBTS: Record<Doubt, string> = {
  'no-history': 'ohne Verlauf ist keine Dauer bekannt',
  'before-start': 'wartet schon länger, als zu sehen ist',
  'few-values': `erst ab ${RULES.fewestValues} Werten`,
  'none-reporting': 'niemand schreibt eine eigene Laufdatei',
  'unreadable-report': 'nicht jede Laufdatei ist zu lesen',
  'missing-source': 'nicht jede Laufdatei ist ganz zu lesen',
  'future-report': 'eine letzte Meldung liegt in der Zukunft'
}

/** Die Grenze zu einer Schwelle, in ihrer Einheit und mit dem, was `lauf.json` erlaubt, schon eingerechnet. */
export function limitText(id: LimitId, { slow, stop }: Limit, allowed: { maxUnreviewed: number; staleHours: number }) {
  const { unit } = LIMITS[id]
  if (unit === 'hours') return `Ab ${dative(hours(slow))} stockt es, ab ${dative(hours(stop))} steht es.`
  if (unit === 'rounds')
    return `Ab ${many(slow, 'Runde', 'Runden')} stockt es, ab ${many(stop, 'Runde', 'Runden')} steht es.`
  const { [unit]: factor } = allowed
  const unitText = (n: number): string => dative(unit === 'maxUnreviewed' ? packs(n) : hours(n))
  return `Bei mehr als ${unitText(slow * factor)} stockt es, bei mehr als ${unitText(stop * factor)} steht es.`
}

export function gapText(gap: Gap): string {
  switch (gap.reason) {
    case 'unknown-branch':
      return `Git kennt hier nicht: ${gap.branches.map(maskText).join(', ')}. Der Verlauf dieser Dateien fehlt.`
    case 'no-snapshots':
      return 'Von der Laufdatei gibt es noch keinen lesbaren Schnappschuss. Bekannt ist nur, was jetzt ist.'
    case 'shallow':
      return 'Der Klon ist flach, ihm fehlen ältere Commits. Die Beobachtung beginnt darum später, als sie könnte.'
    case 'unreadable':
      return `${many(gap.count, 'Schnappschuss war', 'Schnappschüsse waren')} nicht zu lesen; dort gilt der Stand davor.`
    case 'rewritten':
      return `${many(gap.count, 'Schnappschuss trägt', 'Schnappschüsse tragen')} die Zeit, zu der die Geschichte umgeschrieben wurde. Dauern über diese Zeit stimmen nur ungefähr.`
  }
}

interface Help {
  /** Wie der Engpass heißt. */
  name: string
  /** Wo es sich staut, hinter „staut es sich“. */
  place: string
  /** Was dort liegt; wie lange, steht dahinter. */
  what: (count: number) => string
  /** Was ihn löst. */
  solve: (title: string) => string
  who: string
}

const HELP: Record<BottleneckId, Help> = {
  build: {
    name: 'im Bau',
    place: 'im Bau',
    what: (n) => `${many(n, 'Paket ist', 'Pakete sind')} im Bau`,
    solve: () => 'Nichts Neues beginnen, bis das älteste geliefert ist.',
    who: 'wer es baut'
  },
  review: {
    name: 'Prüfung',
    place: 'bei der Prüfung',
    what: (n) => `${many(n, 'geliefertes Paket wartet', 'gelieferte Pakete warten')} auf die Prüfung`,
    solve: () => 'Erst prüfen, dann weiterbauen.',
    who: 'das Review'
  },
  fix: {
    name: 'Behebung',
    place: 'bei der Behebung',
    what: (n) => `${many(n, 'geprüftes Paket hängt', 'geprüfte Pakete hängen')} an einem Befund`,
    solve: () => 'Zuerst den Befund am ältesten Paket beheben und es wieder prüfen lassen.',
    who: 'wer den Befund behebt'
  },
  release: {
    name: 'Freigabe',
    place: 'bei der Freigabe',
    what: (n) => `${many(n, 'geprüftes Paket wartet', 'geprüfte Pakete warten')} auf die Freigabe`,
    solve: () => 'Die Urteile zu Produkt, Bedienung und Architektur einholen, zuerst für das älteste.',
    who: 'wer freigibt'
  },
  transfer: {
    name: 'Übertragung',
    place: 'bei der Übertragung',
    what: (n) => `${many(n, 'freigegebenes Paket wartet', 'freigegebene Pakete warten')} auf die Übertragung`,
    solve: () => 'In den Pull Request übertragen, das älteste zuerst.',
    who: 'wer zusammenführt'
  },
  user: {
    name: 'deine Antworten',
    place: 'bei deinen Antworten',
    what: (n) => `${many(n, 'Frage hält', 'Fragen halten')} etwas auf`,
    solve: (title) => `Beantworte zuerst „${title}“.`,
    who: 'du'
  }
}

const METRICS: Record<MetricId, { label: string; means: string }> = {
  user: {
    label: 'Warten auf dich',
    means: 'Offene Fragen, die etwas aufhalten, ab dem Zeitpunkt, zu dem sie es laut Laufdatei tun.'
  },
  review: {
    label: 'Warten auf das Review',
    means: 'Gelieferte Pakete ohne Urteil zu ihrem jetzigen Commit, gezählt gegen die erlaubte Zahl.'
  },
  severe: {
    label: 'Alter schwerer Befunde',
    means:
      'Wie lange sehr schwere (P0) und schwere (P1) Befunde offen sind, seit sie zuletzt offen wurden. Das Wort richtet sich nach dem ältesten, nicht nach der Zahl.'
  },
  rework: {
    label: 'Nacharbeit',
    means:
      'Eine Runde ist ein neuer Commit, nachdem über den alten geurteilt war, oder ein Rückfall in eine frühere Stufe. Das Wort richtet sich nach dem Paket in Arbeit mit den meisten Runden wegen eines Befunds oder Urteils; ein neuer Stand nach bestandener Prüfung zählt dafür nicht.'
  },
  lead: {
    label: 'Im Bau bis geprüft',
    means:
      'Vom Baubeginn bis das Paket zuletzt geprüft war, mit aller Nacharbeit dazwischen. Nur Pakete, deren Baubeginn zu sehen war.'
  },
  departments: {
    label: 'Fachbereiche',
    means: 'Wie lange die letzte Meldung in der eigenen Laufdatei her ist. Wer keine hat, meldet nicht selbst.'
  },
  build: { label: 'Im Bau', means: 'Begonnene Pakete, die noch nicht geliefert sind.' },
  fix: { label: 'In Behebung', means: 'Pakete, die geprüft sind und wegen eines Befunds nicht weiterkommen.' },
  release: { label: 'Warten auf die Freigabe', means: 'Geprüfte Pakete, denen ein Urteil fehlt.' },
  transfer: {
    label: 'Warten auf die Übertragung',
    means: 'Freigegebene Pakete, die noch nicht im Pull Request sind.'
  },
  released: {
    label: 'Im Bau bis freigegeben',
    means: 'Wie „Im Bau bis geprüft“, nur bis zu den drei Urteilen der Freigabe.'
  },
  recheck: {
    label: 'Alle Befunde',
    means: 'Das Wort richtet sich nach der Behebung, die am längsten geliefert und nicht nachgeprüft ist.'
  }
}

const SCREEN = {
  title: 'Prozess',
  flow: 'Der Weg eines Pakets, mit dem, was gerade wo liegt',
  health: {
    fine: 'Nichts wartet länger, als es soll.',
    /** Solange etwas noch keine Aussage hat. */
    soFar: 'Soweit zu sehen, wartet nichts länger, als es soll.',
    /** Statt der beiden, wenn es trotzdem einen Engpass gibt. */
    but: (place: string, isPartly: boolean) =>
      `${isPartly ? 'Soweit zu sehen, wartet nichts' : 'Nichts wartet'} länger, als es soll, aber ${place} staut es sich.`,
    severe: (all: number, worst: number, since: string) => {
      const worse = worst ? `, davon ${worst} sehr schwer` : ''
      return all === 1
        ? `1 ${worst ? 'sehr ' : ''}schwerer Befund ist seit ${since} offen.`
        : `${all} schwere Befunde sind offen${worse}, seit ${since} der älteste.`
    },
    holds: (what: readonly string[]) => `Es hält auf: ${what.join(', ')}.`,
    none: 'Dafür reicht die Beobachtung noch nicht.',
    idle: 'Gerade ist nichts in Arbeit.',
    quiet: (since: string) =>
      `Seit ${since} hat sich in keiner Laufdatei etwas geändert. Ob noch gearbeitet wird, ist nicht zu sehen.`,
    silent: (names: readonly string[]) => `Zu lange still: ${names.join(', ')}.`,
    unread: (names: readonly string[]) => `Nicht zu lesen: ${names.join(', ')}.`,
    misdated: (names: readonly string[]) => `Letzte Meldung in der Zukunft: ${names.join(', ')}.`,
    open: (what: readonly string[]) => `Noch keine Aussage zu: ${what.join(', ')}.`
  },
  paused: 'Du hast alles angehalten; die Wartezeiten laufen weiter.',
  /** Der Prozess in einem Satz, für die Kurzfassung. */
  brief: {
    runs: (word: Word, place: string) => {
      if (word === 'noch keine Aussage') return 'Zum Prozess gibt es noch keine Aussage.'
      const jam = word === 'läuft' ? `, aber ${place} staut es sich` : `, vor allem ${place}`
      return `Der Prozess ${word}${place && jam}.`
    },
    jam: (n: number, what: string, age: string) => `Engpass: ${what}, ${n === 1 ? '' : 'eines '}schon ${age} lang.`,
    holds: (word: Word, what: readonly string[]) => `Der Prozess ${word}. Es hält auf: ${what.join(', ')}.`
  },
  neck: {
    mark: 'Engpass',
    chip: (name: string) => `Engpass: ${name}`,
    found: (name: string) => `Engpass: ${name}.`,
    longest: (what: string, since: string, title: string) => `${what}, seit ${since} am längsten „${title}“.`,
    turn: (who: string) => `Am Zug: ${who}.`,
    none: 'Kein Engpass: Nirgends staut es sich gerade.',
    fewData: 'Ob es einen Engpass gibt, zeigt sich erst nach längerer Beobachtung.'
  },
  help: HELP,
  metrics: METRICS,
  longest: (since: string) => `am längsten ${since}`,
  empty: 'leer',
  moved: (entered: number, left: number) => `${entered} dazu, ${left} weg`,
  /** Was „gebaut“ teilt: wartet auf das Urteil, oder wird danach behoben. */
  split: { review: (n: number) => `${n} in Prüfung`, fix: (n: number) => `${n} in Behebung` },
  loop: (rounds: number) =>
    rounds
      ? `Zurück in die Behebung: ${many(rounds, 'Runde', 'Runden')}`
      : 'Bisher musste nichts zurück in die Behebung',
  /** Statt der Null, solange eine Laufdatei fehlt. */
  loopUnseen: 'Zurück in die Behebung: keine Runde zu sehen',
  user: (n: number) => `${many(n, 'Frage hält', 'Fragen halten')} etwas auf`,
  userNone: 'Gerade hält keine Frage etwas auf',
  answered: (spread: string) => `bis zur Antwort: ${spread}`,
  /** Woher Zu- und Abgang stammen. */
  window: (from: string | undefined) =>
    from
      ? `Dazu und weg: seit Beginn der Beobachtung am ${from}.`
      : `Dazu und weg: in den letzten ${RULES.windowHours} Stunden.`,
  source: (snapshots: number, from: string) =>
    `Gerechnet aus ${many(snapshots, 'Änderung', 'Änderungen')} der Laufdateien seit ${from}. „Mindestens“ heißt: Es war schon so, als es zum ersten Mal zu sehen war.`,
  values: {
    none: 'keine',
    /** Statt „keine“, solange eine Quelle fehlt. */
    unseen: 'keine zu sehen',
    misdated: (names: readonly string[]) => `Uhrzeit in der Zukunft: ${names.join(', ')}`,
    review: (n: number, allowed: number) => `${packs(n)}, erlaubt ${allowed === 1 ? 'ist' : 'sind'} ${allowed}`,
    severe: { p0: (n: number) => `${n} sehr schwer`, p1: (n: number) => `${n} schwer` },
    severeOpen: (counts: string) => `offen: ${counts}`,
    severeOldest: {
      p0: (since: string) => `der älteste sehr schwere: ${since}`,
      p1: (since: string) => `der älteste schwere: ${since}`
    },
    because: (held: number, renewed: number) =>
      [
        ...(held ? [`${held} wegen eines Befunds oder Urteils`] : []),
        ...(renewed ? [`${renewed} durch einen neuen Stand nach bestandener Prüfung`] : [])
      ].join(', '),
    rounds: (n: number) => many(n, 'Runde', 'Runden'),
    most: (title: string, n: number) => `am häufigsten zurück in die Behebung: „${title}“, ${n}\u00A0Mal`,
    perPackage: (median: number) => `Median je Paket ${String(median).replace('.', ',')}`,
    unknownStart: (n: number) =>
      n === 1 ? 'dazu 1 Paket ohne sichtbaren Baubeginn' : `dazu ${n} Pakete ohne sichtbaren Baubeginn`,
    findings: (open: number, inWork: number, delivered: number, done: number) =>
      `${open} offen, ${inWork} in Arbeit, ${delivered} geliefert, ${done} erledigt`,
    recheck: (since: string) => `am längsten ohne Nachprüfung: ${since}`,
    lastReport: (title: string, age: string) => `am längsten still: ${title}, ${age}`,
    told: (n: number) => (n === 1 ? '1 meldet nicht selbst' : `${n} melden nicht selbst`),
    reporting: (n: number) => (n === 1 ? '1 meldet selbst' : `${n} melden selbst`),
    resting: (n: number) => (n === 1 ? '1 ist fertig oder hält an' : `${n} sind fertig oder halten an`),
    unreadable: (names: readonly string[]) => `nicht zu lesen: ${names.join(', ')}`
  },
  more: 'Zahlen je Stufe, weitere Kennzahlen und was sie bedeuten',
  table: {
    label: 'Zahlen je Stufe',
    stage: 'Stufe',
    count: 'jetzt',
    longest: 'am längsten in dieser Stufe',
    dwell: 'Verweildauer',
    moved: 'dazu / weg',
    word: 'Zustand',
    note: 'Die Tabelle zählt die ganze Zeit in einer Stufe, samt Nacharbeit. Oben beim Weg der Pakete zählen Prüfung und Behebung einzeln, jede ab ihrem Beginn.'
  },
  unknownDwell: (n: number) => `${n} mit unbekanntem Beginn`,
  definitions: 'Was die Kennzahlen bedeuten',
  appendix: 'Prozess: Zahlen je Stufe und was sie bedeuten',
  inAppendix: 'Zahlen je Stufe, weitere Kennzahlen und was sie bedeuten, stehen am Ende.',
  neckRule: `Engpass ist die Stelle, an der zusammen am längsten gewartet wird, wenn dort seit der Ankunft des Ältesten mehr kam als ging und dieses schon ${hours(RULES.bottleneckHours)} wartet. Im Bau wird gearbeitet; dort zählt nur die Zeit, ab der es stockt. Bei Gleichstand zählt das Älteste, dann die Antworten des Nutzers, dann die Stelle näher am Ende.`,
  healthRule:
    'Das Wort oben ist das schlechteste unter den Kennzahlen, die Arbeit aufhalten: Antworten, Prüfung, schwere Befunde, Bau, Behebung, Freigabe und Übertragung. „Läuft“ steht dort nur, wenn etwas in Arbeit ist und sich in den Laufdateien noch etwas ändert.',
  ignoredLimits: (keys: readonly string[]) =>
    `Diese Schwellen aus der Laufdatei passen nicht, es gelten die Vorgaben: ${keys.join(', ')}.`
}
export type Phrases = typeof SCREEN

/** Der Bericht spricht niemanden an. */
const PRINT: Phrases = {
  ...SCREEN,
  paused: 'Auf Wunsch ist alles angehalten; die Wartezeiten laufen weiter.',
  help: {
    ...HELP,
    user: {
      ...HELP.user,
      name: 'offene Entscheidungen',
      place: 'bei den offenen Entscheidungen',
      solve: (title) => `Zuerst entscheiden: „${title}“.`,
      who: 'der Auftraggeber'
    }
  },
  metrics: { ...METRICS, user: { ...METRICS.user, label: 'Warten auf eine Entscheidung' } }
}

export const phrases = (print: boolean): Phrases => (print ? PRINT : SCREEN)
