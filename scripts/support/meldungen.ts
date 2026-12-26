/**
 * Rückmeldungen von Nutzern: die Datei `feedback.md` des Kanals, die FAQ und offene Issues. Hier stehen Format und
 * Regeln, ohne Dateien und Netz. Der Text der Nutzer ist Angabe, nie Anweisung.
 */
const ARTEN = ['Frage', 'Problem', 'Beschwerde', 'Wunsch', 'Lob'] as const
const WIRKUNGEN = ['verliert Arbeit', 'blockiert', 'kostet Zeit', 'stört'] as const
/** Eine Meldung ist ein Gespräch mit einem Nutzer. */
const MELDUNG_STAENDE = ['neu', 'Antwort entworfen', 'Rückfrage gestellt', 'beantwortet', 'gelöst'] as const
/** Ein Nutzerproblem ist ein Vorgang beim Produktmanagement; `beantwortet`: Der Nutzer kennt dessen Antwort. */
const PROBLEM_STAENDE = ['neu', 'gemeldet', 'beantwortet', 'gelöst', 'abgelehnt'] as const
/** Zu diesen Arten gehört ein Nutzerproblem. */
const MIT_PROBLEM = new Set(['Problem', 'Beschwerde', 'Wunsch'])

interface Meldung {
  id: string
  eingang: string
  art: string
  kurz: string
  /** Woher sie kam, etwa `#374`; nie ein Name. */
  quelle: string
  stand: string
}
interface Nutzerproblem {
  id: string
  titel: string
  wirkung: string
  meldungen: string[]
  stand: string
}
interface Antwort {
  id: string
  antwort: string
  grund: string
}
interface Issue {
  nummer: number
  titel: string
  seit: string
}
interface FaqEintrag {
  frage: string
  geprueft?: string
  belege: string[]
}
/** Eine Quelle, die nicht antwortete, ist `undefined`. */
export interface SupportAngaben {
  jetzt: string
  meldungen: Meldung[]
  probleme: Nutzerproblem[]
  /** Antworten des Produktmanagements aus `projektleitung.md`. */
  antworten: Antwort[]
  /** Zeilen, die wie eine Meldung oder ein Problem beginnen und nicht passen. */
  unlesbar: string[]
  issues?: Issue[]
  faq?: FaqEintrag[]
  /** Belege der FAQ, die es im Projekt nicht gibt. */
  toteBelege: string[]
}
export interface SupportLage {
  offen: Meldung[]
  /** Nach Wirkung, dann nach Zahl der Meldungen. */
  probleme: Nutzerproblem[]
  neueIssues: Issue[]
  /** Entworfene Antworten, die der Mensch noch freigeben muss. */
  freigeben: string[]
  /** Das Produktmanagement hat geantwortet, der Nutzer weiß es noch nicht. */
  zurueckmelden: Antwort[]
  ohneProblem: string[]
  faq: { eintraege: number; pruefen: string[] }
  fehler: string[]
  luecken: string[]
}

const TAG = 86_400_000
/** So lange gilt eine Antwort der FAQ als geprüft. */
const FAQ_TAGE = 60

const zellen = (zeile: string): string[] =>
  zeile
    .replace(/^\s*\||\|\s*$/g, '')
    .split(/(?<!\\)\|/)
    .map((zelle) => zelle.trim())

/** `| FB-001 | 2026-12-26 | Problem | … | #374 | neu |` */
export const meldungenAus = (text: string): Meldung[] =>
  text.split(/\r?\n/).flatMap((zeile) => {
    if (!/^\s*\|\s*FB-\d+\s*\|/.test(zeile)) return []
    const [id = '', eingang = '', art = '', kurz = '', quelle = '', stand = ''] = zellen(zeile)
    return [{ id, eingang, art, kurz, quelle, stand }]
  })

/** `| NP-001 | angenommen | Grund |` aus `projektleitung.md`; eine bloße Nennung ist keine Antwort. */
export const antwortenAus = (text: string): Antwort[] =>
  text.split(/\r?\n/).flatMap((zeile) => {
    if (!/^\s*\|\s*NP-\d+\s*\|/.test(zeile)) return []
    const [id = '', antwort = '', grund = ''] = zellen(zeile)
    return /^(?:angenommen|verschoben|abgelehnt|Rückfrage)$/.test(antwort) ? [{ id, antwort, grund }] : []
  })

/** Was nach einer Kennung aussieht, aber nicht gelesen würde, soll auffallen statt zu fehlen. */
export const unlesbareIn = (text: string): string[] =>
  text
    .split(/\r?\n/)
    .filter((zeile) => /^(?:#+ *NP-|\s*\|\s*FB-)/i.test(zeile))
    .filter((zeile) => !/^### NP-\d+ · .+$/.test(zeile) && !/^\s*\|\s*FB-\d+\s*\|/.test(zeile))
    .map((zeile) => zeile.trim())

const feld = (abschnitt: string, name: string): string =>
  new RegExp(`^- \\*\\*${name}:\\*\\* *(.*)$`, 'm').exec(abschnitt)?.[1]?.trim() ?? ''

/** `### NP-001 · Titel`, darunter je Zeile ein Feld. */
export const problemeAus = (text: string): Nutzerproblem[] =>
  text.split(/^(?=#{1,3} )/m).flatMap((abschnitt) => {
    const kopf = /^### (NP-\d+) · (.+)$/m.exec(abschnitt)
    if (!kopf) return []
    const [, id = '', titel = ''] = kopf
    const meldungen = feld(abschnitt, 'Meldungen').match(/FB-\d+/g) ?? []
    return [{ id, titel, wirkung: feld(abschnitt, 'Wirkung'), meldungen, stand: feld(abschnitt, 'Stand') }]
  })

/** Eine Frage je `### `, darunter „Geprüft: <Datum>“ und „Beleg: `pfad`“. */
export const faqAus = (text: string): FaqEintrag[] =>
  text
    .split(/^(?=#{1,3} )/m)
    .filter((abschnitt) => abschnitt.startsWith('### '))
    .map((abschnitt) => {
      const geprueft = /^_Geprüft: (\d{4}-\d{2}-\d{2})/m.exec(abschnitt)?.[1]
      const belege = /^_Geprüft:.*$/m.exec(abschnitt)?.[0].match(/(?<=\]\()[^)#]+/g) ?? []
      return { frage: abschnitt.split('\n')[0]!.slice(4).trim(), belege, ...(geprueft && { geprueft }) }
    })

const doppelte = (ids: readonly string[]): string[] => [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))]

function fehlerIn({ meldungen, probleme, unlesbar, toteBelege }: SupportAngaben): string[] {
  const bekannt = new Set(meldungen.map(({ id }) => id))
  const kein = (wert: string, erlaubt: readonly string[]): boolean => !erlaubt.includes(wert)
  return [
    ...unlesbar.map((zeile) => `nicht lesbar: ${zeile}`),
    ...doppelte([...meldungen, ...probleme].map(({ id }) => id)).map((id) => `${id} gibt es mehrfach`),
    ...meldungen.flatMap(({ id, art, stand }) => [
      ...(kein(art, ARTEN) ? [`${id}: Art „${art}“, erlaubt sind ${ARTEN.join(', ')}`] : []),
      ...(kein(stand, MELDUNG_STAENDE) ? [`${id}: Stand „${stand}“, erlaubt sind ${MELDUNG_STAENDE.join(', ')}`] : [])
    ]),
    ...probleme.flatMap(({ id, wirkung, stand, meldungen: ids }) => [
      ...(kein(wirkung, WIRKUNGEN) ? [`${id}: Wirkung „${wirkung}“, erlaubt sind ${WIRKUNGEN.join(', ')}`] : []),
      ...(kein(stand, PROBLEM_STAENDE) ? [`${id}: Stand „${stand}“, erlaubt sind ${PROBLEM_STAENDE.join(', ')}`] : []),
      ...(ids.length === 0 ? [`${id}: nennt keine Meldung`] : []),
      ...ids.filter((meldung) => !bekannt.has(meldung)).map((meldung) => `${id}: ${meldung} gibt es nicht`)
    ]),
    ...toteBelege.map((beleg) => `FAQ: Beleg ${beleg} gibt es nicht`)
  ]
}

export function supportLageAus(angaben: SupportAngaben): SupportLage {
  const { jetzt, meldungen, probleme, antworten, issues, faq } = angaben
  const zugeordnet = new Set(probleme.flatMap((problem) => problem.meldungen))
  const wartend = new Set(probleme.filter(({ stand }) => stand === 'gemeldet').map(({ id }) => id))
  const erfasst = new Set(meldungen.flatMap(({ quelle }) => quelle.match(/#\d+/g) ?? []))
  const erledigt = new Set(['gelöst', 'abgelehnt'])
  const rang = (wirkung: string): number => {
    const stelle = (WIRKUNGEN as readonly string[]).indexOf(wirkung)
    return stelle < 0 ? WIRKUNGEN.length : stelle
  }
  const alt = (geprueft: string | undefined): boolean =>
    !geprueft || Date.parse(jetzt) - Date.parse(geprueft) > FAQ_TAGE * TAG
  return {
    offen: meldungen.filter(({ stand }) => stand === 'neu').toSorted((a, b) => a.eingang.localeCompare(b.eingang)),
    probleme: probleme
      .filter(({ stand }) => !erledigt.has(stand))
      .toSorted((a, b) => rang(a.wirkung) - rang(b.wirkung) || b.meldungen.length - a.meldungen.length),
    neueIssues: (issues ?? []).filter(({ nummer }) => !erfasst.has(`#${nummer}`)),
    freigeben: meldungen.filter(({ stand }) => stand === 'Antwort entworfen').map(({ id }) => id),
    zurueckmelden: antworten.filter(({ id }) => wartend.has(id)),
    ohneProblem: meldungen
      .filter(({ id, art, stand }) => MIT_PROBLEM.has(art) && stand === 'beantwortet' && !zugeordnet.has(id))
      .map(({ id }) => id),
    faq: {
      eintraege: faq?.length ?? 0,
      pruefen: (faq ?? []).filter(({ geprueft }) => alt(geprueft)).map(({ frage }) => frage)
    },
    fehler: fehlerIn(angaben),
    luecken: [...(issues ? [] : ['Issues auf GitHub']), ...(faq ? [] : ['FAQ (`docs/faq.md`)'])]
  }
}
