/**
 * Der Stand eines PR-Stapels: Pull Requests, die aufeinander aufbauen, von der Wurzel nach oben. Aus gelesenen Angaben wird
 * je Glied ein Zustand und eine Reihenfolge der nächsten Schritte. Reine Regeln, ohne Git und GitHub; was fehlt, steht
 * als Lücke da und nie als „in Ordnung“.
 */
import { wegNachMain } from '../lagebild/lage.ts'
import type { LieferPr, Pruefung } from '../lieferweg/weg.ts'

/** Ein Stand, den ein Lieferant auf seinem Fork bereitgelegt hat, im Vergleich zum letzten Commit des Pull Requests. */
export interface Lieferung {
  commit: string
  stand: 'gleich' | 'neu' | 'auseinander'
}
/** Eine Quelle, die nicht antwortete, ist `undefined`. */
export interface Gelesen {
  hinterBasis?: number
  /** Dateien, die ein Probelauf des Merges mit der Basis nicht von selbst zusammenführt. */
  konflikte?: string[]
  hinterWurzel?: number
  pruefungen?: Pruefung[]
  /** `null`: gelesen, aber es liegt keine da. Ohne Fork wird nicht danach gefragt. */
  lieferung?: Lieferung | null
}
export interface StapelAngaben {
  wurzel: LieferPr
  prs: readonly LieferPr[]
  gelesen: ReadonlyMap<number, Gelesen>
  /** Wurde nach Lieferungen gefragt? Nur dann ist eine fehlende Antwort eine Lücke. */
  mitLieferungen: boolean
}
type Ci = 'grün' | 'rot' | 'läuft' | 'keine' | 'unbekannt'
export interface Glied extends Gelesen {
  pr: LieferPr
  basisNummer?: number
  ci: Ci
  /** Das unterste Glied darunter, das zuerst in Ordnung kommen muss. */
  wartetAuf?: number
}
interface Schritt {
  amZug: 'Integration' | 'Umsetzung' | 'Lieferant'
  text: string
}
export interface Stapel {
  wurzel: LieferPr
  glieder: Glied[]
  schritte: Schritt[]
  hinweise: string[]
  luecken: string[]
}

const kurz = (commit: string): string => commit.slice(0, 10)
const einige = (dateien: readonly string[]): string =>
  dateien.slice(0, 3).join(', ') + (dateien.length > 3 ? ` und ${dateien.length - 3} weitere` : '')

/** Die Wurzel und alles, was über sie nach `main` kommt; jedes Glied steht direkt hinter seinem Unterbau. */
export function gliederAb(wurzel: LieferPr, prs: readonly LieferPr[]): LieferPr[] {
  const darueber = prs.filter((pr) => pr !== wurzel && wegNachMain(pr, prs).includes(wurzel))
  const ab = (pr: LieferPr): LieferPr[] => [
    pr,
    ...darueber
      .filter(({ basis }) => basis === pr.zweig)
      .toSorted((a, b) => a.nummer - b.nummer)
      .flatMap(ab)
  ]
  return ab(wurzel)
}

export function ciAus(pruefungen: readonly Pruefung[] | undefined): Ci {
  if (!pruefungen) return 'unbekannt'
  const gibt = (ergebnis: Pruefung['ergebnis']): boolean =>
    pruefungen.some((pruefung) => pruefung.ergebnis === ergebnis)
  if (gibt('rot')) return 'rot'
  if (gibt('offen')) return 'läuft'
  return gibt('gruen') ? 'grün' : 'keine'
}

const zurueck = ({ hinterBasis = 0, konflikte = [] }: Gelesen): boolean => hinterBasis > 0 || konflikte.length > 0

function schritteFuer({
  pr,
  basisNummer,
  ci,
  hinterBasis = 0,
  konflikte = [],
  lieferung,
  wartetAuf
}: Glied): Schritt[] {
  const basis = basisNummer === undefined ? `\`${pr.basis}\`` : `#${basisNummer}`
  const schritte: (Schritt | false)[] = [
    lieferung?.stand === 'neu' && {
      amZug: 'Integration',
      text: `#${pr.nummer}: Lieferung \`${kurz(lieferung.commit)}\` prüfen`
    },
    lieferung?.stand === 'auseinander' && {
      amZug: 'Lieferant',
      text: `#${pr.nummer}: Lieferung \`${kurz(lieferung.commit)}\` enthält \`${kurz(pr.kopf)}\` nicht, zuerst diesen Stand holen`
    },
    ci === 'rot' && { amZug: 'Umsetzung', text: `#${pr.nummer}: CI ist rot` },
    // Wer auf einem wackeligen Unterbau auffrischt, tut es zweimal.
    wartetAuf === undefined &&
      konflikte.length > 0 && {
        amZug: 'Umsetzung',
        text: `#${pr.nummer}: Konflikt mit ${basis} in ${einige(konflikte)}`
      },
    wartetAuf === undefined &&
      konflikte.length === 0 &&
      hinterBasis > 0 && {
        amZug: 'Integration',
        text: `#${pr.nummer}: ${hinterBasis} Commits hinter ${basis}, ohne Konflikt`
      }
  ]
  return schritte.filter((schritt) => schritt !== false)
}

/** Ein Glied mit mehr von der Wurzel als sein Unterbau: Die Konflikte sind dort gelöst und kämen darunter noch einmal. */
function schonGeloest(glieder: readonly Glied[], wurzel: LieferPr): string[] {
  const nach = new Map(glieder.map((glied) => [glied.pr.nummer, glied]))
  return glieder.flatMap(({ pr, basisNummer, hinterWurzel }) => {
    const unten = basisNummer === undefined ? undefined : nach.get(basisNummer)
    if (!unten || unten.pr === wurzel || hinterWurzel === undefined || unten.hinterWurzel === undefined) return []
    if (hinterWurzel >= unten.hinterWurzel) return []
    return [
      `#${pr.nummer} enthält mehr von #${wurzel.nummer} als sein Unterbau #${unten.pr.nummer}: Die Lösung der Konflikte von dort übernehmen, nicht neu lösen.`
    ]
  })
}

const lueckenVon = (glied: Glied, wurzel: LieferPr, mitLieferungen: boolean): string[] => {
  const fehlt: [boolean, string][] = [
    [glied.pruefungen === undefined, 'Prüfungen der CI'],
    [glied.hinterBasis === undefined, 'Abstand zur Basis'],
    [glied.konflikte === undefined, 'Konflikte mit der Basis'],
    [glied.pr !== wurzel && glied.hinterWurzel === undefined, `Abstand zu #${wurzel.nummer}`],
    [mitLieferungen && glied.lieferung === undefined, 'Lieferung']
  ]
  const namen = fehlt.flatMap(([gilt, name]) => (gilt ? [name] : []))
  return namen.length > 0 ? [`#${glied.pr.nummer}: ${namen.join(', ')}`] : []
}

export function stapelAus({ wurzel, prs, gelesen, mitLieferungen }: StapelAngaben): Stapel {
  const reihe = gliederAb(wurzel, prs)
  const wackelig = new Set(reihe.filter(({ nummer }) => zurueck(gelesen.get(nummer) ?? {})).map(({ nummer }) => nummer))
  const glieder = reihe.map((pr): Glied => {
    const angaben = gelesen.get(pr.nummer) ?? {}
    const basisNummer = prs.find(({ zweig }) => zweig === pr.basis)?.nummer
    // `wegNachMain` geht nach unten; das letzte wackelige Glied darauf liegt am tiefsten.
    const wartetAuf = pr === wurzel ? undefined : wegNachMain(pr, prs).findLast(({ nummer }) => wackelig.has(nummer))
    return {
      ...angaben,
      pr,
      ci: ciAus(angaben.pruefungen),
      ...(basisNummer !== undefined && { basisNummer }),
      ...(wartetAuf && { wartetAuf: wartetAuf.nummer })
    }
  })
  return {
    wurzel,
    glieder,
    schritte: glieder.flatMap(schritteFuer),
    hinweise: schonGeloest(glieder, wurzel),
    luecken: glieder.flatMap((glied) => lueckenVon(glied, wurzel, mitLieferungen))
  }
}
