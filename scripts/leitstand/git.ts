/**
 * Git für den Leitstand, nur lesend und ohne Netz. Namen von Branches und Dateien kommen aus Laufdateien fremder Rechner:
 * Sie werden nie zur Option, und ein Pfad verlässt das Repository nicht.
 */
import { execFileSync } from 'node:child_process'

/** Ein Merge mit seiner Zeit in Millisekunden. */
export interface Merge {
  subject: string
  at: number
}

export interface Repository {
  /** Ob dem Klon ältere Commits fehlen: Dann sind Merges und Abstände zwischen Branches nicht zu zählen. */
  isShallow(): boolean
  /** Der Text der Datei auf dem Branch; `undefined`, wenn es Branch oder Datei nicht gibt oder der Name nicht erlaubt ist. */
  read(ref: string, file: string): string | undefined
  /** Ob es den Branch hier gibt. */
  knows(ref: string): boolean
  /** Die Dateien unter `folder` auf dem Branch. */
  files(ref: string, folder: string): string[]
  /** Wie viele Commits von `main` dem Branch `stand` fehlen; `undefined`, wenn Git einen von beiden nicht kennt. */
  behind(stand: string, main: string): number | undefined
  /** Die Merges, die der Branch selbst bekam, nicht die aus gemergten Branches; der jüngste zuerst. */
  merges(ref: string): Merge[]
  /** Wann der Commit entstand, in Millisekunden; `undefined`, wenn es ihn hier nicht gibt. */
  committed(commit: string): number | undefined
  /** Die Betreffzeilen des Haupt-Branches bis zu dem Stand, den `stand` schon enthält. */
  arrived(stand: string, main: string): string[]
}

const REF = /^[\p{L}\p{N}_][\p{L}\p{N}_./+#@-]*$/u
const COMMIT = /^[0-9a-f]{7,64}$/u
const PATH = /^[\p{L}\p{N}_.][\p{L}\p{N}_ ./+#@-]*$/u
export const safeRef = (ref: string): boolean => REF.test(ref) && !ref.includes('..')
export const safePath = (path: string): boolean => PATH.test(path) && !path.split('/').includes('..')

/** Sekunden, wie Git sie mit `%ct` nennt: ohne Zeitzone, darum auf jedem Rechner gleich. */
const momentOf = (seconds: string): number => Number(seconds) * 1000
function mergeFrom(line: string): Merge {
  const space = line.indexOf(' ')
  return { at: momentOf(line.slice(0, space)), subject: line.slice(space + 1) }
}

const numberOf = (text: string | undefined): number | undefined => (text === undefined ? undefined : Number(text))

export function repositoryAt(folder: string): Repository {
  const git = (...args: string[]): string | undefined => {
    try {
      return execFileSync('git', args, {
        cwd: folder,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
        maxBuffer: 2 ** 26,
        windowsHide: true
      })
    } catch {
      return undefined
    }
  }
  const lines = (...args: string[]): string[] => (git(...args) ?? '').split('\n').filter(Boolean)
  /** Wer `log.showSignature` eingestellt hat, bekäme sonst fremde Zeilen dazwischen. */
  const log = (format: string, ...args: string[]): string[] =>
    lines('log', '--no-show-signature', '--encoding=UTF-8', `--format=${format}`, ...args)
  return {
    isShallow: () => git('rev-parse', '--is-shallow-repository')?.trim() === 'true',
    read: (ref, file) => (safeRef(ref) && safePath(file) ? git('cat-file', 'blob', `${ref}:${file}`) : undefined),
    knows: (ref) => safeRef(ref) && git('rev-parse', '--verify', '--quiet', `${ref}^{commit}`) !== undefined,
    files: (ref, path) =>
      safeRef(ref) && safePath(path)
        ? (git('ls-tree', '-r', '-z', '--name-only', '--full-tree', ref, '--', path) ?? '').split('\0').filter(Boolean)
        : [],
    behind: (stand, main) =>
      safeRef(stand) && safeRef(main) ? numberOf(git('rev-list', '--count', `${stand}..${main}`, '--')) : undefined,
    merges: (ref) => (safeRef(ref) ? log('%ct %s', '--merges', '--first-parent', ref, '--').map(mergeFrom) : []),
    committed(commit) {
      const [seconds] = COMMIT.test(commit) ? log('%ct', '-1', commit, '--') : []
      return seconds === undefined ? undefined : momentOf(seconds)
    },
    arrived(stand, main) {
      const shared = safeRef(stand) && safeRef(main) ? git('merge-base', stand, main)?.trim() : undefined
      return shared ? log('%s', '--first-parent', shared, '--') : []
    }
  }
}
