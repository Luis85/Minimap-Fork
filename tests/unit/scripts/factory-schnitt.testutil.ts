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

/** Die Laufdatei der Leitung auf ihrem Branch; `git switch` führt danach zurück auf den Stand. */
export function lead(at: Shop, content: object) {
  at.git('switch', '-q', '-c', 'factory/kasse/art-director', 'main')
  at.commit({ '.scratch/kasse/factory/lauf.json': JSON.stringify({ title: 'Kasse', ...content }) })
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
