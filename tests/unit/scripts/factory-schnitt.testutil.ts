/** Ein Stand auf `main` für `npm run factory -- schnitt`, mit Antworten von GitHub und der Laufdatei der Leitung. */
import { type Shop, shop } from './factory.testutil.ts'

export const REPOSITORY = 'repos/acme/kasse'
const OLD_RUN = '2026-01-05T10:00:00Z'
export const NEW_RUN = '2026-01-05T11:00:00Z'

export const run = (commit: string, part: object = {}) => ({
  id: 7,
  path: '.github/workflows/checks.yml',
  head_sha: commit,
  status: 'completed',
  conclusion: 'success',
  created_at: OLD_RUN,
  ...part
})
export const job = (name: string, conclusion: string | null = 'success') => ({
  name,
  status: conclusion ? 'completed' : 'in_progress',
  conclusion
})

export interface Ci {
  runs: (commit: string) => object[]
  jobs?: object[]
}

/** Ein Stand auf `main` mit Remote auf GitHub, dessen Läufe `ci` beschreibt. */
export function cutWith(ci: Ci, files: Record<string, string> = { 'src/kasse.ts': 'export const x = 2\n' }) {
  const at = shop()
  at.git('remote', 'add', 'fork', 'https://github.com/acme/kasse.git')
  at.git('switch', '-q', '-c', 'pr-12/stand')
  const commit = at.commit(files)
  at.gh({
    [`${REPOSITORY}/actions/runs?head_sha=${commit}`]: { workflow_runs: ci.runs(commit) },
    [`${REPOSITORY}/actions/runs/7/jobs`]: { jobs: ci.jobs ?? [job('CI grün')] }
  })
  return { at, commit }
}
export const GREEN: Ci = { runs: (commit) => [run(commit)] }

export function look(at: Shop, commit: string, more: string[] = []) {
  const { exit, json } = at.factory(['schnitt', commit, '--basis', 'main', '--json', ...more])
  const cut: { result: string; checks: { name: string; state: string; text: string }[] } = json()
  return { exit, result: cut.result, of: (name: string) => cut.checks.filter((one) => one.name === name) }
}

/**
 * Die Laufdatei der Leitung auf ihrem Branch; `git switch` führt danach zurück auf den Stand. Hat er mehrere Commits, bekommt der erste
 * ein eigenes freies Paket, denn Code ohne Paket hielte jeden Schnitt auf.
 */
export function lead(at: Shop, content: { packages?: object[]; [field: string]: unknown }) {
  const [start = '', ...others] = at.git('rev-list', '--topo-order', '--reverse', 'main..pr-12/stand').split('\n')
  const begin = others.length ? [{ id: 'anfang', commit: start, review: free(start) }] : []
  const packages = content.packages && [...content.packages, ...begin]
  at.git('switch', '-q', '-c', 'factory/kasse/art-director', 'main')
  at.commit({ '.scratch/kasse/factory/lauf.json': JSON.stringify({ title: 'Kasse', ...content, packages }) })
  at.git('switch', '-q', 'pr-12/stand')
}

/** Der grüne Lauf aus `GREEN`, auf einem späteren Commit. */
export const greenOn = (at: Shop, commit: string) =>
  at.gh({
    [`${REPOSITORY}/actions/runs?head_sha=${commit}`]: { workflow_runs: [run(commit)] },
    [`${REPOSITORY}/actions/runs/7/jobs`]: { jobs: [job('CI grün')] }
  })

/** Ein freies Paket mit diesem Commit und daneben `pack` mit einem offenen P0. */
export const withFree = (commit: string, pack: { id: string; [field: string]: unknown }) => ({
  packages: [{ id: 'offline', commit, review: { verdict: 'frei', commit } }, pack],
  findings: [{ id: 'K2', package: pack.id, severity: 'P0', title: 'Bon weg', state: 'offen' }]
})

export const CODE = (name: string) => ({ [`src/${name}.ts`]: 'export {}\n' })

export const RELEASED = { product: 'frei', ux: 'frei', architecture: 'frei' }
export const free = (commit: string) => ({ verdict: 'frei', commit })

/**
 * Drei Commits: `first` und `cut` stecken im Schnitt, `later` nicht. Dazu je ein freies Paket für die beiden im Schnitt; bei
 * `loose` gehört `cut` zu keinem.
 */
export function three(message = 'Kasse aufgeräumt', files: Record<string, string> = CODE('zwei')) {
  const { at, commit: first } = cutWith(GREEN)
  const cut = at.commit(files, message)
  const later = at.commit(CODE('drei'), 'Später')
  greenOn(at, cut)
  const judged = (rest: object[], pack: object, more: object) => {
    lead(at, {
      packages: [{ id: 'offline', commit: first, review: free(first) }, { id: 'drucker', ...pack }, ...rest],
      ...more
    })
    const seen = look(at, cut, ['--laufdateien'])
    at.git('branch', '-D', 'factory/kasse/art-director')
    return { ...seen, pack: seen.of('Paket drucker')[0], beyond: seen.of('Nicht in diesem Commit')[0]?.text }
  }
  const judge = (pack: object, more: object = {}) =>
    judged([{ id: 'rest', commit: cut, review: free(cut) }], pack, more)
  const loose = (pack: object, more: object = {}) => judged([], pack, more)
  return { at, first, cut, later, judge, loose }
}

export type Judge = ReturnType<typeof three>

/** Ein P0, der schon in main steckt, mit dem Ticket, das ihn behebt. */
export const BUG = { id: 'K7', package: 'offline', severity: 'P0', title: 'Bon doppelt', state: 'offen' }
export const FILE = '.scratch/kasse/issues/09-bon-doppelt.md'
export const TICKET = '# Bon doppelt\n\n**Status:** ready-for-agent\n'
export const allowed = { inMainFindings: 'Hinweis' }
export const marked = { ...BUG, inMain: 'kasse/09' }

/** Der Schnitt mit diesen Befunden; `drucker` liegt außerhalb. */
export const seen = ({ judge }: Judge, more: object) => {
  const { result, of } = judge({ cutNote: 'außerhalb' }, more)
  return { result, open: of('Offene P0 und P1')[0], known: of('Schon in main')[0]?.text, of }
}

export const OPEN = 'Code ohne Paket'

/** Ein Stand, in den Branches gemergt werden; `judge` prüft ihn mit genau diesen Paketen. */
export function merging() {
  const { at, commit: first } = cutWith(GREEN)
  const merge = (from: string, message: string, more: Record<string, string> = {}, how: string[] = []) => {
    at.git('-c', 'user.name=t', '-c', 'user.email=t@t', 'merge', '-q', '--no-ff', ...how, '-m', message, from)
    for (const [file, text] of Object.entries(more)) at.write(file, text)
    at.git('add', '-A')
    at.git('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '--amend', '--no-edit')
    return at.git('rev-parse', 'HEAD')
  }
  /** Ein Branch ab dem ersten Commit mit je einem Commit pro Betreff; danach wieder auf dem Stand. */
  const branch = (name: string, ...messages: string[]) => {
    at.git('switch', '-q', '-c', name, first)
    const made = messages.map((message, nth) => at.commit(CODE(`${name}-${nth}`), message))
    at.git('switch', '-q', 'pr-12/stand')
    return made
  }
  const judge = (...packages: object[]) => {
    const cut = at.git('rev-parse', 'pr-12/stand')
    greenOn(at, cut)
    lead(at, { packages: [{ id: 'erstes', commit: first, review: free(first) }, ...packages] })
    const seen = look(at, cut, ['--laufdateien'])
    at.git('branch', '-D', 'factory/kasse/art-director')
    return { ...seen, open: seen.of(OPEN)[0]?.text }
  }
  return { at, first, merge, branch, judge }
}
