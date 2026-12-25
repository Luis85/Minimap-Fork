/**
 * Welche anderen offenen Branches in einem Branch stecken, auch in einem älteren Stand: So kam ein Ticket mit einem schon
 * behobenen P1 des Vorgängers in den Stand, ohne dass es jemand sah.
 */
import type { Git } from './git.ts'

export interface Contained {
  /** Der Name ohne den des Remotes: `pr-12/kasse-04` hier und im Fork ist derselbe Branch. */
  branch: string
  /** Der jüngste Commit dieses Branches, der enthalten ist. */
  commit: string
  /** Wie viele Commits der Branch seither weiter ist; 0: ganz enthalten. */
  missing: number
}

interface Tip {
  branch: string
  tip: string
}

/** `git for-each-ref` nennt Zeiger wie `origin/HEAD` mit `symref`; sie sind kein eigener Branch. */
const FORMAT = '--format=%(refname)%09%(objectname)%09%(symref)'

function openBranches(git: Git, base: string): Tip[] {
  return git.lines('for-each-ref', FORMAT, `--no-merged=${base}`, 'refs/heads', 'refs/remotes').flatMap((line) => {
    const [ref = '', tip = '', symref] = line.split('\t')
    if (symref) return []
    return [{ branch: ref.replace(/^refs\/(?:heads|remotes\/[^/]+)\//, ''), tip }]
  })
}

/** Nur die eigene Linie eines Branches zählt: Was er selbst aus anderen gemergt hat, gehört jenen. */
function sharedWith(git: Git, base: string, own: ReadonlySet<string>, { branch, tip }: Tip): Contained[] {
  const line = git.lines('rev-list', '--first-parent', tip, `^${base}`)
  const missing = line.findIndex((commit) => own.has(commit))
  const commit = line[missing]
  return commit ? [{ branch, commit, missing }] : []
}

/**
 * Die offenen Branches in `commit`, die `base` noch nicht enthält. Zweigen mehrere vom selben Commit ab, nennt Git nicht,
 * wem er gehört: Endet einer genau dort, ist er es, sonst stehen alle da. Wer auf
 * `commit` steht oder aufbaut, steckt nicht darin.
 */
export function containedBranches(git: Git, base: string, commit: string, self: string): Contained[] {
  const own = new Set(git.lines('rev-list', commit, `^${base}`))
  const found = openBranches(git, base)
    .filter(({ branch }) => branch !== self)
    .flatMap((one) => sharedWith(git, base, own, one))
    .filter((one) => one.commit !== commit)
  const complete = new Set(found.filter(({ missing }) => missing === 0).map((one) => one.commit))
  const named = new Map<string, Contained>()
  for (const one of found) {
    if (one.missing > 0 && complete.has(one.commit)) continue
    // Hier und im Fork verschieden weit: Es zählt, was am meisten fehlt.
    const known = named.get(one.branch)
    if (!known || known.missing < one.missing) named.set(one.branch, one)
  }
  return [...named.values()].toSorted((a, b) => a.missing - b.missing || a.branch.localeCompare(b.branch))
}
