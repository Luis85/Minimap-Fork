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
  /** Er ändert höchstens Dokumente und Tests. */
  isHarmless: boolean
  /** Als Merge weicht er in mehr als Dokumenten und Tests von dem ab, was Git beim erneuten Mergen ergibt. */
  mergesCode: boolean
}

/**
 * Ob ein Merge nichts Eigenes bringt und nur einen Stand hereinholt, zu dem `isKnown` ja sagt: Git mergt dafür noch einmal und
 * vergleicht den Baum. `into` ist der Stand, in den er mergt.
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
  isOwned: (hash: string) => boolean
}

/** Ein Commit ohne Paket; `inside` sind bei einem Merge die, um die es in einem Stand geht, der selbst zu einem Paket gehört. */
export interface Stray extends Pick<Commit, 'hash' | 'subject'> {
  inside: readonly Pick<Commit, 'hash' | 'subject'>[]
}

/**
 * Die Commits auf der Linie des Schnitts, die mehr als Dokumente und Tests ändern und zu keinem Paket gehören. Was in einem gemergten
 * Branch steckt, vertritt der Merge. Bringt er nichts Eigenes, gilt für die Linie des geholten Standes dieselbe Frage: Sonst löschte
 * ein Merge die Meldung, die derselbe Commit direkt auf der Linie auslöst. Sie gilt auch, wenn vom geholten Stand nur Dokumente
 * ankommen: Vielleicht hat dort jemand geprüften Code verworfen.
 */
export function codeWithoutPackage(cut: Cut): Stray[] {
  const { git, commit, changes, fetchesOnly, settled, isOwned } = cut
  const open = changes.filter(({ hash, isHarmless, parents }) => (!isHarmless || parents.length > 1) && !isOwned(hash))
  /** `isDropped`: Vom Code dieser Linie kommt im Schnitt nichts an. */
  const straysUpTo = (tip: string, seen: readonly string[], isDropped = false): Stray[] => {
    const line = new Set(git.lines('rev-list', '--first-parent', tip, ...seen.map((one) => `^${one}`)))
    const strayAt = ({ hash, subject, isHarmless, mergesCode, parents: [into = '', from = ''] }: Commit): Stray[] => {
      const below = (): Stray[] => straysUpTo(from, [...seen, into], isDropped || isHarmless)
      // Dort zählt nur, wer Code ändert oder verwirft; ein Konflikt in einem Dokument tut beides nicht.
      if (isHarmless || (isDropped && from && !mergesCode)) {
        const inside = below()
        return inside.length ? [{ hash, subject, inside }] : []
      }
      let inside: Stray[] = []
      const isCovered = fetchesOnly(hash, () => {
        const strays = below()
        if (isOwned(from)) inside = strays
        return !strays.length
      })
      return isCovered ? [] : [{ hash, subject, inside }]
    }
    return open.filter(({ hash }) => line.has(hash)).flatMap(strayAt)
  }
  return straysUpTo(commit, settled)
}

const nameAll = (commits: readonly Pick<Commit, 'hash' | 'subject'>[]): string =>
  commits.map(({ hash, subject }) => `${short(hash)} „${subject}“`).join(', ')

export const strayText = (commits: readonly Stray[]): string => {
  const named = commits.map((one) => nameAll([one]) + (one.inside.length ? ` (darin ${nameAll(one.inside)})` : ''))
  return (
    `kein Paket nennt ${named.join(', ')}. Trag jeden an seinem Paket unter merges am Ticket ein, nicht als commit (das ist nur der ` +
    'letzte Merge), oder dort das Ticket, das er laut Betreff bringt; sonst gibt das Review den ganzen Schnitt frei (Paket ' +
    '„schnitt-m<nummer>“). Tragen mehrere Tickets die Nummer im Betreff, hilft nur merges. Steht hinter einem Merge kein „darin“, ' +
    'kann auch in seinem Branch Code ohne Paket liegen'
  )
}
