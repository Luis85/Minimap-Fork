/**
 * Der Weg eines Pull Requests nach `main`: aus gelesenen Angaben werden Hürden in der Reihenfolge, in der sie fallen
 * müssen, je mit dem, der am Zug ist. Reine Regeln, ohne Git und GitHub; was fehlt, steht als Lücke da und nie als
 * erledigt. Den Merge selbst nennt der Weg nie als Aufgabe eines Agenten.
 */
import { wegNachMain, type Pr } from '../lagebild/lage.ts'

export interface LieferPr extends Pr {
  kopf: string
  entwurf: boolean
  marken: string[]
}
export interface Pruefung {
  name: string
  /** `sonst`: abgebrochen; übersprungene Läufe kommen gar nicht erst hierher. */
  ergebnis: 'gruen' | 'rot' | 'offen' | 'sonst'
}
export interface Ticket {
  id: string
  offeneKriterien: number
  /** Steht in der Prüfspalte oder ist geschlossen. */
  fertig: boolean
}
interface Ueberschneidung {
  nummer: number
  dateien: string[]
  /** Die davon, die ein Probelauf des Merges nicht von selbst zusammenführt; nicht probiert ist `undefined`. */
  konflikte?: string[]
}
/** Eine Quelle, die nicht antwortete, ist `undefined`. */
export interface Angaben {
  pr: LieferPr
  prs: LieferPr[]
  pruefungen?: Pruefung[]
  /** Namen derer, deren letztes Review Änderungen verlangt. */
  aenderungenVerlangt?: string[]
  hinterBasis?: number
  konflikte?: string[]
  tickets?: Ticket[]
  ueberschneidungen?: Ueberschneidung[]
  /** Weitere Branches, die den letzten Commit schon enthalten, ohne eigenen Pull Request. */
  enthaltenIn?: string[]
}
type AmZug = 'Umsetzung' | 'Prüfung' | 'CI' | 'Nutzer' | 'anderer Pull Request'
interface Huerde {
  amZug: AmZug
  text: string
}
export interface Lieferweg {
  pr: LieferPr
  huerden: Huerde[]
  /** Pull Requests, die direkt auf diesem aufbauen. */
  dahinter: number[]
  ueberschneidungen: Ueberschneidung[]
  mergeArt: string
  hinweise: string[]
  luecken: string[]
}

/** Das Tor der CI für einen Merge; das des Entwurfs reicht dafür nicht (ADR 0023). */
const TOR = 'CI grün'
/** Sammeltore: Ist ein anderer Job rot, sind sie nur die Folge. */
const TORE: readonly string[] = [TOR, 'Entwurf grün']
const NAMEN = {
  pruefungen: 'Prüfungen der CI',
  aenderungenVerlangt: 'Reviews',
  hinterBasis: 'Abstand zur Basis',
  konflikte: 'Konflikte mit der Basis',
  tickets: 'Tickets des Pull Requests',
  ueberschneidungen: 'Überschneidung mit anderen Pull Requests',
  enthaltenIn: 'Branches, die darauf aufbauen'
} as const

const aufzaehlung = (namen: readonly string[], hoechstens = 5): string =>
  namen.slice(0, hoechstens).join(', ') + (namen.length > hoechstens ? ` und ${namen.length - hoechstens} weitere` : '')

/** Was andere zuerst tun müssen. */
function vorher({ pr, prs }: Angaben): Huerde[] {
  const davor = wegNachMain(pr, prs)
  return [
    ...davor
      .toReversed()
      .map(({ nummer, titel }): Huerde => ({ amZug: 'anderer Pull Request', text: `#${nummer} zuerst: ${titel}` })),
    ...(pr.marken.includes('blocked')
      ? [{ amZug: 'Nutzer', text: 'als blockiert markiert, Blocker klären' } as const]
      : [])
  ]
}

/** Was am Inhalt noch zu tun ist. */
function inhalt({ pr, konflikte = [], hinterBasis = 0, tickets = [], aenderungenVerlangt = [] }: Angaben): Huerde[] {
  const unfertig = tickets.filter(({ fertig }) => !fertig)
  const kriterien = unfertig.reduce((summe, { offeneKriterien }) => summe + offeneKriterien, 0)
  const huerden: (Huerde | false)[] = [
    unfertig.length > 0 && {
      amZug: 'Umsetzung',
      text: `${unfertig.length} von ${tickets.length} Tickets sind nicht in der Prüfspalte (${kriterien} offene Kriterien): ${aufzaehlung(unfertig.map(({ id }) => id))}`
    },
    konflikte.length > 0 && {
      amZug: 'Umsetzung',
      text: `Konflikt mit \`${pr.basis}\` in ${aufzaehlung(konflikte)}`
    },
    konflikte.length === 0 &&
      hinterBasis > 0 && { amZug: 'Umsetzung', text: `${hinterBasis} Commits hinter \`${pr.basis}\`` },
    aenderungenVerlangt.length > 0 && {
      amZug: 'Umsetzung',
      text: `Änderungen verlangt von ${aufzaehlung(aenderungenVerlangt)}`
    }
  ]
  return huerden.filter((huerde) => huerde !== false)
}

/** Was die CI auf dem letzten Commit sagt. */
function ciHuerden({ entwurf }: LieferPr, pruefungen: readonly Pruefung[]): Huerde[] {
  const mit = (ergebnis: Pruefung['ergebnis']): string[] =>
    pruefungen.filter((pruefung) => pruefung.ergebnis === ergebnis).map(({ name }) => name)
  const alleRot = mit('rot')
  const ursachen = alleRot.filter((name) => !TORE.includes(name))
  const rot = ursachen.length > 0 ? ursachen : alleRot
  const offen = mit('offen')
  if (rot.length + offen.length === 0)
    return entwurf || mit('gruen').includes(TOR)
      ? []
      : [{ amZug: 'CI', text: `\`${TOR}\` fehlt auf dem letzten Commit` }]
  const huerden: (Huerde | false)[] = [
    rot.length > 0 && {
      amZug: 'Umsetzung',
      text: `rot: ${aufzaehlung(rot)}; was danach kommt, lief nicht, weitere Fehler sind möglich`
    },
    offen.length > 0 && { amZug: 'CI', text: `läuft noch: ${aufzaehlung(offen)}` }
  ]
  return huerden.filter((huerde) => huerde !== false)
}

/** Übergabe und Nachweis, bevor der Nutzer über den Merge entscheidet. */
function uebergabe({ entwurf, stufe, marken }: LieferPr): Huerde[] {
  const huerden: (Huerde | false)[] = [
    entwurf && {
      amZug: 'Nutzer',
      text: `noch Entwurf: \`prepare-pr-review\` bereitet vor, bereit setzt der Nutzer; erst dann läuft die volle CI (\`${TOR}\`)`
    },
    !entwurf &&
      stufe !== 'in-review' && {
        amZug: 'Umsetzung',
        text: 'Übergabe zum Review fehlt (`prepare-pr-review`, Stufe `in-review`)'
      },
    !marken.includes('done') && {
      amZug: 'Prüfung',
      text: 'unabhängiger Nachweis fehlt (`prove-pr-done`, Label `done`), dazu „Von Hand prüfen“ aus der Beschreibung'
    }
  ]
  return huerden.filter((huerde) => huerde !== false)
}

export function lieferwegAus(angaben: Angaben): Lieferweg {
  const { pr, prs, tickets, ueberschneidungen = [], enthaltenIn = [] } = angaben
  const dahinter = prs.filter(({ basis }) => basis === pr.zweig).map(({ nummer }) => nummer)
  return {
    pr,
    huerden: [...vorher(angaben), ...inhalt(angaben), ...ciHuerden(pr, angaben.pruefungen ?? []), ...uebergabe(pr)],
    dahinter: dahinter.toSorted((a, b) => a - b),
    ueberschneidungen: ueberschneidungen.toSorted((a, b) => b.dateien.length - a.dateien.length || a.nummer - b.nummer),
    mergeArt:
      dahinter.length + enthaltenIn.length > 0
        ? 'Merge-Commit, kein Squash: Andere bauen auf diesen Commits auf.'
        : 'Frei wählbar: Kein offener Pull Request und kein bekannter Branch baut darauf auf.',
    hinweise: [
      ...(enthaltenIn.length > 0 ? [`Diese Branches enthalten die Commits schon: ${aufzaehlung(enthaltenIn)}`] : []),
      ...(tickets?.length === 0 ? ['Kein Ticket genannt oder geändert; der Umfang steht nur in der Beschreibung.'] : [])
    ],
    luecken: Object.entries(NAMEN).flatMap(([feld, name]) =>
      angaben[feld as keyof typeof NAMEN] === undefined ? [name] : []
    )
  }
}

/** Die Pull Requests, die weder vor noch hinter diesem liegen; nur mit ihnen ist eine Überschneidung eine Nachricht. */
export const daneben = (pr: LieferPr, prs: readonly LieferPr[]): LieferPr[] => {
  const davor = wegNachMain(pr, prs)
  return prs.filter((anderer) => {
    if (anderer.nummer === pr.nummer || davor.some(({ nummer }) => nummer === anderer.nummer)) return false
    return !wegNachMain(anderer, prs).some(({ nummer }) => nummer === pr.nummer)
  })
}

/** Stand eines Tickets aus seiner Datei; Kästchen unter `## Comments` sind keine Kriterien. */
export function ticketAus(pfad: string, text: string): Ticket {
  const [, bereich = '', nummer = ''] = /\.scratch\/([^/]+)\/issues\/(\d+)-/.exec(pfad) ?? []
  const auftrag = text.split(/^## (?:Comments|Kommentare)\s*$/m)[0] ?? ''
  return {
    id: `${bereich}/${nummer}`,
    offeneKriterien: auftrag.match(/^\s*- \[ \]/gm)?.length ?? 0,
    fertig: /^stage:\s*(?:verify|done)\s*$/m.test(text) || /^\*\*Status:\*\*\s*(?:resolved|wontfix)\b/m.test(text)
  }
}
