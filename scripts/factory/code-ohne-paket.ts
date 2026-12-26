/**
 * Code im Schnitt, den kein Paket nennt: Kein Urteil deckt ihn, also hat ihn vielleicht niemand geprüft. Eine Frage für den ganzen
 * Schnitt, denn wem ein solcher Commit gehört, ist an keinem einzelnen Paket zu sehen.
 */
import { type Git, short } from './git.ts'

/** Ein Commit, wie `git log` ihn nennt. */
interface Commit {
  hash: string
  subject: string
  /** Bei einem Merge zuerst der Stand, in den er mergt. */
  parents: readonly string[]
  /** Er ändert höchstens Markdown und Tests. */
  isHarmless: boolean
}

/**
 * Ob ein Merge nichts Eigenes bringt und nur einen Stand hereinholt, zu dem `isKnown` ja sagt: Git mergt dafür noch einmal und
 * vergleicht den Baum.
 */
export type FetchesOnly = (hash: string, isKnown: (from: string, into: string) => boolean) => boolean

export function fetchesOnlyIn(git: Git, commits: readonly Commit[]): FetchesOnly {
  const parentsOf = new Map(commits.map(({ hash, parents }) => [hash, parents]))
  const pure = new Map<string, boolean>()
  const isPure = (hash: string, into: string, from: string): boolean => {
    const { status, stdout } = git.run(['merge-tree', '--write-tree', into, from])
    return status === 0 && stdout.trim() === git.text('rev-parse', `${hash}^{tree}`).trim()
  }
  return (hash, isKnown) => {
    const [into, from, ...more] = parentsOf.get(hash) ?? []
    if (!into || !from || more.length || !isKnown(from, into)) return false
    const known = pure.get(hash) ?? isPure(hash, into, from)
    pure.set(hash, known)
    return known
  }
}

interface Cut {
  git: Git
  commit: string
  changes: readonly Commit[]
  fetchesOnly: FetchesOnly
  /** Stände, in denen alles geprüft ist: die Basis und jedes „frei“ für einen ganzen Schnitt. */
  settled: readonly string[]
  /** Commits, zu denen ein Paket eingetragen ist oder die ein „frei“ nennt. */
  entered: ReadonlySet<string>
  isOwned: (hash: string) => boolean
}

/**
 * Die Commits auf der Linie des Schnitts, die mehr als Markdown und Tests ändern und zu keinem Paket gehören. Was in einem gemergten
 * Branch steckt, vertritt der Merge. Er zählt nicht, wenn er nur hereinholt, was schon geprüft ist.
 */
export function codeWithoutPackage(cut: Cut): Commit[] {
  const { git, commit, changes, fetchesOnly, settled, entered, isOwned } = cut
  const settledOut = settled.map((one) => `^${one}`)
  const open = new Set(git.lines('rev-list', commit, ...settledOut))
  const line = new Set(git.lines('rev-list', '--first-parent', commit, ...settledOut))
  // Bringt der Stand weitere eingetragene Commits mit, ist er ein Sammelstand: Ein Urteil deckt nicht, was sonst darin steckt.
  const isAlone = (from: string, into: string): boolean =>
    entered.has(from) &&
    !git.lines('rev-list', from, `^${into}`, ...settledOut).some((one) => one !== from && entered.has(one))
  const isChecked = (from: string, into: string): boolean => !open.has(from) || isAlone(from, into)
  return changes
    .filter(({ hash, isHarmless }) => line.has(hash) && !isHarmless && !isOwned(hash))
    .filter(({ hash }) => !fetchesOnly(hash, isChecked))
}

export const strayText = (commits: readonly Pick<Commit, 'hash' | 'subject'>[]): string =>
  `kein Paket nennt ${commits.map(({ hash, subject }) => `${short(hash)} „${subject}“`).join(', ')}. ` +
  'Trag jeden an seinem Paket als Merge ein, oder das Review gibt den ganzen Schnitt frei (Paket „schnitt-m<nummer>“)'
