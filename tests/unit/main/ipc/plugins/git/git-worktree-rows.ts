/**
 * Die Zeilen der Operationen zu Worktrees und Prüfung (git/12, git/13) für die Sperre des Datenordners, wie in `git-rows.ts`: Der
 * Worktree liegt offen in der Umgebung, die Datei darin aber zählt an ihrem Ort im Hauptordner.
 */
import { join } from 'node:path'
import { HASH } from '@tests/fakes/git-world'
import { SECRET_NAME } from '@tests/files/data-folder-world'
import type { Row } from './git-rows'

const nothing = () => ({})
const ONLY_INSIDE = ['inside'] as const
/** Aus dem Datenordner an einen offenen Ort umbenannt; auch der alte Name zählt. */
const renamed = (path: string) => ({ path: 'offen.txt', from: path })
/** Ohne den Namen im Text: Dann zählt nur, ob die Datei selbst genannt ist. */
const quiet = () => ({ text: 'main' })
const ticket = '.scratch/karte/issues/01-a.md'
const diff =
  (comparison: object, name?: string) =>
  (path: string, tree: string): object => ({ worktree: tree, comparison, path: name ?? path })
const review =
  (source: 'committed' | 'open', name?: string) =>
  (path: string, tree: string): object => ({ path: tree, file: name ?? path, source })
const commit = (_path: string, tree: string) => ({ worktree: tree, hash: HASH })
const details = (_path: string, tree: string) => ({ path: tree })

export const WORKTREE_ROWS: Readonly<Record<string, Row>> = {
  // Nennt nur den Branch; zu ist er, wenn die Umgebung selbst im Datenordner liegt.
  'git.watch-branch': { input: nothing, situations: ONLY_INSIDE, found: ({ branch }) => branch === 'main' },
  // Nennt keine Datei, zählt aber auch keine, die zu ist.
  'git.watch-checkout': {
    input: nothing,
    found: ({ checkout }) => (checkout as { changes: number } | null)?.changes === 1
  },
  'git.watch-worktrees': {
    input: nothing,
    world: (path, environment) => ({ text: 'main', worktree: join(environment, path) })
  },
  'git.worktree-details': { input: details, world: quiet },
  'git.worktree-details#renamed': { input: details, world: (path) => ({ ...renamed(path), text: 'main' }) },
  'git.worktree-details#main': { input: () => ({ path: null }), world: quiet },
  'git.worktree-details#count': { input: details, world: quiet, found: ({ fileCount }) => fileCount === 1 },
  'git.worktree-commit': { input: commit, world: quiet },
  'git.worktree-commit#renamed': { input: commit, world: (path) => ({ ...renamed(path), text: 'main' }) },
  'git.worktree-diff#branch': { input: diff({ kind: 'branch' }) },
  'git.worktree-diff#uncommitted': { input: diff({ kind: 'uncommitted' }) },
  'git.worktree-diff#untracked': { input: diff({ kind: 'uncommitted' }), world: () => ({ untracked: true }) },
  'git.worktree-diff#commit': { input: diff({ kind: 'commit', hash: HASH }) },
  'git.worktree-diff#renamed': { input: diff({ kind: 'uncommitted' }, 'offen.txt'), world: renamed },
  'git.worktree-diff#branch-renamed': { input: diff({ kind: 'branch' }, 'offen.txt'), world: renamed },
  'git.worktree-diff#commit-renamed': { input: diff({ kind: 'commit', hash: HASH }, 'offen.txt'), world: renamed },
  'git.worktree-diff#main': {
    input: (path) => ({ worktree: null, comparison: { kind: 'uncommitted' }, path })
  },
  'git.review-diff#open': { input: review('open') },
  'git.review-diff#untracked': { input: review('open'), world: () => ({ untracked: true }) },
  'git.review-diff#committed': { input: review('committed'), world: () => ({}) },
  'git.review-diff#renamed': { input: review('open', 'offen.txt'), world: renamed },
  'git.worktree-text#open': { input: review('open') },
  'git.worktree-text#committed': { input: review('committed') },
  'git.file-review': { input: (_path, tree) => ({ ticket, worktree: tree }) },
  // Ein Ticket im Datenordner ist für andere zu, auch wenn seine Dateien offen sind.
  'git.file-review#ticket': {
    input: (path, tree) => ({ ticket: path, worktree: tree }),
    accepted: () => 'offen.txt',
    found: ({ accepted }) => (accepted as unknown[]).length === 1
  },
  'git.markdown-head': { input: (path) => ({ path }), file: `ablage/${SECRET_NAME}.md` },
  'git.clean-up-preview': { input: details, world: quiet },
  'git.clean-up-preview#untracked': { input: details, world: () => ({ ...quiet(), untracked: true }) },
  // Der Inhalt geht nur an das Fenster; die Antwort sagt, dass das Feld die Datei zeigt.
  'git.show-worktree-file': {
    input: (path, tree) => ({ path: tree, file: path, slot: 'p1' }),
    found: ({ outcome }) => outcome === 'shown'
  },
  'git.remove-entries-preview': {
    input: nothing,
    // Eine Datei statt eines Ordners: Für Git fehlt der Worktree.
    world: (path, environment) => ({ text: 'main', worktree: join(environment, path) })
  }
}

/** Lesen nur das Profil. */
export const NO_FILES = ['git.setup-approval'] as const
