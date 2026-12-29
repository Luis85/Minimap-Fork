/**
 * Liest die Angaben zum Weg eines Pull Requests: GitHub über `gh api` (REST, geht auch in der Cloud), Dateien und
 * Konflikte aus dem lokalen Git. Schreibt keine Refs und holt nichts; fehlt ein Commit lokal, fehlt die Angabe.
 */
import { prAus } from '../lagebild/lesen.ts'
import { oder, systemLauf, vorhanden, zeilen, type SystemLauf } from '../lib/system-lauf.ts'
import { daneben, ticketAus, type Angaben, type LieferPr, type Pruefung, type Ticket } from './weg.ts'

const SEITE = 100

export interface RohPull {
  number: number
  title: string
  body: string | null
  draft: boolean
  updated_at: string
  head: { ref: string; sha: string }
  base: { ref: string }
  labels: { name: string }[]
}
export const lieferPrAus = (roh: RohPull): LieferPr => ({
  ...prAus({
    number: roh.number,
    title: roh.title,
    headRefName: roh.head.ref,
    baseRefName: roh.base.ref,
    updatedAt: roh.updated_at,
    labels: roh.labels,
    statusCheckRollup: null
  }),
  kopf: roh.head.sha,
  entwurf: roh.draft,
  marken: roh.labels.map(({ name }) => name)
})

export interface RohPruefung {
  name: string
  status: string
  conclusion: string | null
  started_at: string | null
}
/** Je Name zählt der jüngste Lauf; Übersprungenes sagt nichts. */
export function pruefungenAus(roh: readonly RohPruefung[]): Pruefung[] {
  const beste = new Map<string, RohPruefung>()
  for (const lauf of roh) {
    const bisher = beste.get(lauf.name)
    if (!bisher || (lauf.started_at ?? '') > (bisher.started_at ?? '')) beste.set(lauf.name, lauf)
  }
  return [...beste.values()].flatMap(({ name, status, conclusion }): Pruefung[] => {
    if (status !== 'completed') return [{ name, ergebnis: 'offen' }]
    if (conclusion === 'skipped' || conclusion === 'neutral') return []
    if (conclusion === 'success') return [{ name, ergebnis: 'gruen' }]
    return [{ name, ergebnis: conclusion === 'failure' || conclusion === 'timed_out' ? 'rot' : 'sonst' }]
  })
}

interface RohReview {
  user: { login: string } | null
  state: string
}
/** Es gilt das letzte Urteil je Person; ein bloßer Kommentar ändert es nicht. */
export function aenderungenVerlangtVon(roh: readonly RohReview[]): string[] {
  const urteile = new Map<string, string>()
  for (const { user, state } of roh)
    if (state === 'APPROVED' || state === 'CHANGES_REQUESTED' || state === 'DISMISSED')
      urteile.set(user?.login ?? 'unbekannt', state)
  return [...urteile].flatMap(([wer, urteil]) => (urteil === 'CHANGES_REQUESTED' ? [wer] : []))
}

/** `gh api` für ein Repository; `{owner}/{repo}` füllt `gh` aus dem Ordner. */
export function github(lauf: SystemLauf, repo: string | undefined) {
  const wurzel = `repos/${repo ?? '{owner}/{repo}'}`
  const holen = async <T>(pfad: string): Promise<T> => JSON.parse(await lauf('gh', ['api', `${wurzel}/${pfad}`])) as T
  /** Alle Seiten; `--paginate` hört in der Cloud manchmal still nach der ersten auf. */
  const alle = async <T>(pfad: string, liste: (antwort: never) => T[] = (antwort) => antwort): Promise<T[]> => {
    const ergebnis: T[] = []
    for (let seite = 1; ; seite += 1) {
      const teil = liste(await holen<never>(`${pfad}${pfad.includes('?') ? '&' : '?'}per_page=${SEITE}&page=${seite}`))
      ergebnis.push(...teil)
      if (teil.length < SEITE) return ergebnis
    }
  }
  return { holen, alle }
}

/** Was das lokale Git über Commits weiß; ein Commit, der hier fehlt, lässt die Frage scheitern. */
export function lokal(lauf: SystemLauf) {
  const git = (...args: string[]): Promise<string> => lauf('git', args)
  return {
    git,
    geaendert: async (basis: string, kopf: string): Promise<string[]> =>
      zeilen(await git('diff', '--name-only', `${basis}...${kopf}`)),
    hinter: async (kopf: string, basis: string): Promise<number> =>
      Number(await git('rev-list', '--count', `${kopf}..${basis}`)),
    /** Probelauf ohne Arbeitsbaum. Exit 1 heißt Konflikt; dann steht nach dem Baum je Zeile eine Datei. */
    konflikte: async (basis: string, kopf: string): Promise<string[]> => {
      try {
        await git('merge-tree', '--write-tree', '--name-only', '--no-messages', basis, kopf)
        return []
      } catch (error) {
        const { code, stdout } = error as { code?: number; stdout?: string }
        if (code !== 1 || !stdout) throw error
        return zeilen(stdout).slice(1)
      }
    }
  }
}
type Lokal = ReturnType<typeof lokal>

const TICKET = /\.scratch\/[\w-]+\/issues\/\d+-[\w-]+\.md/g

/** Tickets, die der Pull Request ändert oder in seiner Beschreibung nennt, in der Fassung seines letzten Commits. */
async function ticketsVon(
  { git }: Lokal,
  kopf: string,
  dateien: readonly string[],
  beschreibung: string
): Promise<Ticket[]> {
  const pfade = new Set(
    [...dateien.join('\n').matchAll(TICKET), ...beschreibung.matchAll(TICKET)].map(([pfad]) => pfad)
  )
  const tickets: Ticket[] = []
  for (const pfad of [...pfade].toSorted((a, b) => a.localeCompare(b))) {
    // Ein im Pull Request gelöschtes Ticket gibt es am letzten Commit nicht mehr.
    const text = await oder(git('show', `${kopf}:${pfad}`))
    if (text !== undefined) tickets.push(ticketAus(pfad, text))
  }
  return tickets
}

/** Gemeinsame Dateien mit einem anderen Pull Request und was ein Probelauf davon nicht zusammenführt. */
async function gemeinsames(
  { geaendert, konflikte }: Lokal,
  eigene: { kopf: string; dateien: readonly string[] },
  anderer: { nummer: number; basis: string; kopf: string }
): Promise<NonNullable<Angaben['ueberschneidungen']>[number]> {
  const dateien = (await geaendert(anderer.basis, anderer.kopf)).filter((datei) => eigene.dateien.includes(datei))
  const streit = dateien.length > 0 ? await oder(konflikte(eigene.kopf, anderer.kopf)) : []
  const eigenerStreit = streit?.filter((datei) => dateien.includes(datei))
  return { nummer: anderer.nummer, dateien, ...(eigenerStreit && { konflikte: eigenerStreit }) }
}

/** Branches der Remotes, die den Commit enthalten und keinem offenen Pull Request gehören. */
async function enthaltenIn({ git }: Lokal, kopf: string, prs: readonly LieferPr[]): Promise<string[]> {
  const eigene = new Set(prs.map(({ zweig }) => zweig))
  const format = '--format=%(refname:lstrip=3)'
  const zweige = zeilen(await git('for-each-ref', '--contains', kopf, format, 'refs/remotes'))
  return [...new Set(zweige)].filter((zweig) => zweig !== 'HEAD' && !eigene.has(zweig))
}

/** Alles, was am Inhalt hängt; dafür müssen die Commits lokal da sein. */
async function inhaltVon(
  hier: Lokal,
  pr: LieferPr,
  prs: readonly LieferPr[],
  basis: string,
  spitzen: ReadonlyMap<string, string>,
  beschreibung: string
) {
  const dateien = await hier.geaendert(basis, pr.kopf)
  const andere = daneben(pr, prs).map((anderer) => ({
    ...anderer,
    basis: spitzen.get(anderer.basis) ?? anderer.basis
  }))
  const [tickets, gemeinsam] = await Promise.all([
    oder(ticketsVon(hier, pr.kopf, dateien, beschreibung)),
    oder(Promise.all(andere.map((anderer) => gemeinsames(hier, { kopf: pr.kopf, dateien }, anderer))))
  ])
  return { tickets, ueberschneidungen: gemeinsam?.filter((eintrag) => eintrag.dateien.length > 0) }
}

export async function leseAngaben(
  nummer: number,
  repo?: string,
  lauf: SystemLauf = systemLauf
): Promise<Angaben | undefined> {
  const { holen, alle } = github(lauf, repo)
  const hier = lokal(lauf)
  const roh = await alle<RohPull>('pulls?state=open')
  const selbst = roh.find(({ number }) => number === nummer)
  if (!selbst) return undefined
  const pr = lieferPrAus(selbst)
  const prs = roh.map(lieferPrAus)
  const spitzen = new Map(prs.map(({ zweig, kopf }) => [zweig, kopf]))
  const main = await oder(holen<{ object: { sha: string } }>('git/ref/heads/main'))
  if (main) spitzen.set('main', main.object.sha)
  // Eine Basis ohne Pull Request, die nicht `main` ist, kennt nur das lokale Git.
  const basis = spitzen.get(pr.basis) ?? `origin/${pr.basis}`
  const [laeufe, reviews, darauf, hinterBasis, konflikte, inhalt] = await Promise.all([
    oder(
      alle<RohPruefung>(`commits/${pr.kopf}/check-runs`, (antwort: { check_runs: RohPruefung[] }) => antwort.check_runs)
    ),
    oder(alle<RohReview>(`pulls/${nummer}/reviews`)),
    oder(enthaltenIn(hier, pr.kopf, prs)),
    oder(hier.hinter(pr.kopf, basis)),
    oder(hier.konflikte(basis, pr.kopf)),
    oder(inhaltVon(hier, pr, prs, basis, spitzen, selbst.body ?? ''))
  ])
  return {
    pr,
    prs,
    ...vorhanden({
      pruefungen: laeufe && pruefungenAus(laeufe),
      aenderungenVerlangt: reviews && aenderungenVerlangtVon(reviews),
      enthaltenIn: darauf,
      hinterBasis,
      konflikte,
      ...inhalt
    })
  }
}
