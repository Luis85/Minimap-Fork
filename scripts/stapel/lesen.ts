/**
 * Liest die Angaben zu einem Stapel: Pull Requests und Prüfungen über `gh api`, Abstände und Konflikte aus dem lokalen
 * Git. Holt nichts und schreibt nichts; fehlt ein Commit lokal, fehlt die Angabe.
 */
import { github, lieferPrAus, lokal, pruefungenAus, type RohPruefung, type RohPull } from '../lieferweg/lesen.ts'
import type { LieferPr } from '../lieferweg/weg.ts'
import { oder, systemLauf, vorhanden, type SystemLauf } from '../lib/system-lauf.ts'
import { gliederAb, type StapelAngaben, type Gelesen, type Lieferung } from './stapel.ts'

/** Auf diesem Branch seines Forks legt ein Lieferant einen fertigen Stand für den Pull Request bereit. */
const lieferzweig = (nummer: number): string => `pr-${nummer}/uebertrag`

/** Vergleicht über GitHub, damit niemand den Fork holen muss. */
async function lieferungVon(
  { holen }: ReturnType<typeof github>,
  { nummer, kopf }: LieferPr
): Promise<Lieferung | null> {
  // Eine leere Liste heißt „keine Lieferung“; ein einzelner Branch antwortete dann mit einem Fehler.
  const refs = await holen<{ ref: string; object: { sha: string } }[]>(`git/matching-refs/heads/${lieferzweig(nummer)}`)
  const commit = refs.find(({ ref }) => ref === `refs/heads/${lieferzweig(nummer)}`)?.object.sha
  if (!commit) return null
  if (commit === kopf) return { commit, stand: 'gleich' }
  const { status } = await holen<{ status: string }>(`compare/${kopf}...${commit}?per_page=1`)
  // `behind`: Der Pull Request ist schon weiter und enthält die Lieferung.
  if (status === 'behind' || status === 'identical') return { commit, stand: 'gleich' }
  return { commit, stand: status === 'ahead' ? 'neu' : 'auseinander' }
}

export async function leseStapel(
  nummer: number,
  fork?: string,
  lauf: SystemLauf = systemLauf
): Promise<StapelAngaben | undefined> {
  const hauptprojekt = github(lauf, undefined)
  const lieferant = fork === undefined ? undefined : github(lauf, fork)
  const { hinter, konflikte } = lokal(lauf)
  const prs = (await hauptprojekt.alle<RohPull>('pulls?state=open')).map(lieferPrAus)
  const wurzel = prs.find((pr) => pr.nummer === nummer)
  if (!wurzel) return undefined
  const spitzen = new Map(prs.map(({ zweig, kopf }) => [zweig, kopf]))
  const gelesen = new Map<number, Gelesen>()
  // Nacheinander: Ein Probelauf braucht bei großen Ständen viel Speicher, und ein Stapel hat schnell zehn Glieder.
  for (const pr of gliederAb(wurzel, prs)) {
    const basis = spitzen.get(pr.basis) ?? `origin/${pr.basis}`
    const pruefungen = await oder(
      hauptprojekt.alle<RohPruefung>(
        `commits/${pr.kopf}/check-runs`,
        (antwort: { check_runs: RohPruefung[] }) => antwort.check_runs
      )
    )
    const angaben: Gelesen = vorhanden({
      hinterBasis: await oder(hinter(pr.kopf, basis)),
      konflikte: await oder(konflikte(basis, pr.kopf)),
      hinterWurzel: pr === wurzel ? undefined : await oder(hinter(pr.kopf, wurzel.kopf)),
      pruefungen: pruefungen && pruefungenAus(pruefungen)
    })
    const lieferung = lieferant ? await oder(lieferungVon(lieferant, pr)) : undefined
    gelesen.set(pr.nummer, { ...angaben, ...(lieferung !== undefined && { lieferung }) })
  }
  return { wurzel, prs, gelesen, mitLieferungen: fork !== undefined }
}
