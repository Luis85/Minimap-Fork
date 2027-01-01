/**
 * Der Stand der Zielarchitektur aus `docs/architecture.md`: was fällig ist, welche Ziele ohne Ticket oder fertig gebaut
 * sind, welche Regel niemand prüft und was offen ist. Reine Regeln, ohne Dateien und Git; was fehlt, steht als Lücke da.
 */
import type { Ticket } from '../lieferweg/weg.ts'
import type { Werte } from './kennzahlen.ts'

/** So oft wird das Ziel mit dem Code verglichen; derselbe Takt steht im Workflow `architektur-konformitaet`. */
const TAKT_TAGE = 7
/** So viele Commits überholen den geprüften Stand auch vor Ablauf des Takts. */
const TAKT_COMMITS = 500
const TAG_MS = 86_400_000

interface Ziel {
  ziel: string
  stand: string
  tickets: string[]
}
interface Regel {
  ebene: string
  text: string
  /** Kein Werkzeug hält sie ein. */
  ungeprueft: boolean
}
interface Frage {
  frage: string
  entscheidet: string
}
interface Abschnitt {
  commit?: string
  datum?: string
  ziele: Ziel[]
  regeln: Regel[]
  fragen: Frage[]
}
/** Eine Quelle, die nicht antwortete, ist `undefined`. */
export interface ArchitekturAngaben {
  jetzt: string
  abschnitt: Abschnitt
  /** Commits seit dem geprüften Stand. */
  seither?: number
  /** Der jüngste Bericht einer Konformitätsprüfung; `null`: Es gibt keinen. */
  bericht: { pfad: string; datum: string; plan: boolean; werte?: Werte } | null
  /** Nur gefundene Tickets. */
  tickets: ReadonlyMap<string, Ticket>
  vorgeschlageneAdrs: string[]
}
export interface Lage {
  faellig: string[]
  fertigGebaut: string[]
  ohneTicket: string[]
  inArbeit: string[]
  ungeprueft: Record<string, string[]>
  regeln: number
  fragen: Frage[]
  vorgeschlageneAdrs: string[]
  luecken: string[]
}

/** Nummern hinter einem Bereich: `agenten-zugriff/31 bis 33, 40` nennt vier Tickets. */
const NENNUNG = /([a-z][a-z-]*[a-z])\/(\d{2,3})((?:(?:,| bis| und) \d{2,3}(?![\d/]))*)/g

export function ticketsIn(text: string): string[] {
  const ids = [...text.matchAll(NENNUNG)].flatMap(([, bereich = '', erste = '', rest = '']) => {
    const nummern = [Number(erste)]
    for (const [, wort, zahl] of rest.matchAll(/(,| bis| und) (\d+)/g)) {
      const bisher = nummern.at(-1) ?? 0
      const ziel = Number(zahl)
      const von = wort === ' bis' ? bisher + 1 : ziel
      for (let nummer = von; nummer <= ziel; nummer += 1) nummern.push(nummer)
    }
    return nummern.map((nummer) => `${bereich}/${String(nummer).padStart(2, '0')}`)
  })
  return [...new Set(ids)]
}

/** Zeilen einer Tabelle ohne Kopf; `\|` gehört zum Text. */
function tabelle(text: string): string[][] {
  const zeilen = text.split('\n').filter((zeile) => zeile.startsWith('|'))
  return zeilen.slice(2).map((zeile) =>
    zeile
      .split(/(?<!\\)\|/)
      .slice(1, -1)
      .map((zelle) => zelle.trim())
  )
}

/** Teile unter den Überschriften einer Ebene, je mit ihrem Titel. */
function teile(text: string, marke: string): { titel: string; inhalt: string }[] {
  return text
    .split(new RegExp(`^${marke} `, 'm'))
    .slice(1)
    .map((teil) => {
      const [titel = '', ...rest] = teil.split('\n')
      return { titel: titel.trim(), inhalt: rest.join('\n') }
    })
}

const ohneLinks = (text: string): string => text.replaceAll(/\[([^\]]*)\]\([^)]*\)/g, '$1')

/** Die Regel ohne ihre Quellen: Text bis zur letzten Klammer mit „prüft:“. */
const regelAus = (ebene: string, zeile: string): Regel => ({
  ebene,
  text: ohneLinks(zeile).replace(/ \((?:(?! \().)*prüft: .*$/, ''),
  ungeprueft: /prüft: (?:[^)]*, sonst )?niemand/.test(zeile)
})

/** `undefined`: Das Dokument hat keinen Abschnitt „Zielarchitektur“. */
export function abschnittAus(dokument: string): Abschnitt | undefined {
  const text = dokument.replaceAll('\r\n', '\n')
  const ziel = teile(text, '##').find(({ titel }) => titel === 'Zielarchitektur')
  if (!ziel) return undefined
  const [, commit, datum] =
    /<!-- zielarchitektur: stand=([0-9a-f]{7,40}) datum=(\d{4}-\d\d-\d\d) -->/.exec(ziel.inhalt) ?? []
  const unter = teile(ziel.inhalt, '###')
  const zeilenVon = (titel: string): string[][] => tabelle(unter.find((teil) => teil.titel === titel)?.inhalt ?? '')
  return {
    ...(commit !== undefined && { commit }),
    ...(datum !== undefined && { datum }),
    ziele: zeilenVon('Weg dorthin').map(([name = '', , stand = '', ticket = '']) => ({
      ...{ ziel: ohneLinks(name), stand },
      tickets: ticketsIn(ticket)
    })),
    regeln: unter
      .filter(({ titel }) => titel.startsWith('Ebene '))
      .flatMap(({ titel, inhalt }) =>
        inhalt.split('\n').flatMap((zeile) => (zeile.startsWith('- ') ? [regelAus(titel, zeile.slice(2))] : []))
      ),
    fragen: zeilenVon('Offen').map(([frage = '', , entscheidet = '']) => ({ frage: ohneLinks(frage), entscheidet }))
  }
}

const tageSeit = (datum: string, jetzt: string): number =>
  Math.floor((Date.parse(jetzt.slice(0, 10)) - Date.parse(datum)) / TAG_MS)

function abschnittFaellig({ jetzt, abschnitt, seither }: ArchitekturAngaben): string[] {
  const { commit, datum } = abschnitt
  const ohneStand = 'Abschnitt auffrischen: Er nennt keinen geprüften Stand.'
  if (datum === undefined) return [ohneStand]
  const faellig = commit === undefined ? [ohneStand] : []
  const zuAlt = tageSeit(datum, jetzt) >= TAKT_TAGE || (seither ?? 0) >= TAKT_COMMITS
  if (seither === 0 || !zuAlt) return faellig
  const commits = seither === undefined ? '' : `, seither ${seither} Commits`
  return [...faellig, `Abschnitt auffrischen: zuletzt am ${datum} geprüft${commits}.`]
}

function pruefungFaellig({ jetzt, bericht }: ArchitekturAngaben): string[] {
  if (bericht === null) return ['Konformitätsprüfung: Es gibt noch keine.']
  const tage = tageSeit(bericht.datum, jetzt)
  return [
    ...(tage >= TAKT_TAGE ? [`Konformitätsprüfung: die letzte ist ${tage} Tage alt (${bericht.pfad}).`] : []),
    ...(bericht.plan ? [] : [`Verbesserungsplan: ${bericht.pfad} hat keinen.`])
  ]
}

const zeile = ({ ziel, stand }: Ziel): string => `${ziel} (${stand})`

export function lageAus(angaben: ArchitekturAngaben): Lage {
  const { abschnitt, seither, tickets, vorgeschlageneAdrs } = angaben
  const offen = abschnitt.ziele.filter(({ stand }) => stand !== 'steht')
  const fertig = (id: string): boolean => tickets.get(id)?.fertig === true
  const gebaut = offen.filter((ziel) => ziel.tickets.length > 0 && ziel.tickets.every(fertig))
  const fehlend = [...new Set(offen.flatMap((ziel) => ziel.tickets))].filter((id) => !tickets.has(id))
  const ungeprueft: Record<string, string[]> = {}
  for (const { ebene, text, ungeprueft: ohne } of abschnitt.regeln) if (ohne) (ungeprueft[ebene] ??= []).push(text)
  return {
    faellig: [...abschnittFaellig(angaben), ...pruefungFaellig(angaben)],
    fertigGebaut: gebaut.map(zeile),
    ohneTicket: offen.filter((ziel) => ziel.tickets.length === 0).map(zeile),
    inArbeit: offen
      .filter((ziel) => ziel.tickets.length > 0 && !gebaut.includes(ziel))
      .map((ziel) => `${zeile(ziel)}: ${ziel.tickets.filter(fertig).length} von ${ziel.tickets.length} Tickets gebaut`),
    ungeprueft,
    regeln: abschnitt.regeln.length,
    fragen: abschnitt.fragen,
    vorgeschlageneAdrs,
    luecken: [
      ...(abschnitt.commit !== undefined && seither === undefined
        ? [`Commits seit ${abschnitt.commit}: in diesem Klon unbekannt`]
        : []),
      ...fehlend.map((id) => `Ticket ${id}: keine Datei`)
    ]
  }
}
