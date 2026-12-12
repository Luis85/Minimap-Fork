/**
 * Die Quelle „Worktrees“ (suche/03, nur unter „Alle“): der Hauptordner und die
 * Worktrees des offenen Ordners, rechts der Branch. Zusammengeführte stehen
 * hinten und sind gekennzeichnet.
 */
import { worktreeName, type WorktreeView } from '../../../../shared/git/worktrees'
import type { Messages } from '../../../../shared/i18n'
import type { SearchSource } from '../app-search'
import { rankedHits } from './ranked'

export interface WorktreeSearchData {
  messages: Messages
  /** Ohne Git kein Hauptordner und keine Worktrees. */
  git: boolean
  /** Der Branch des Hauptordners, wenn bekannt. */
  mainBranch: string | null
  worktrees: readonly Pick<WorktreeView, 'path' | 'branch' | 'state'>[]
}

export interface WorktreeSourceInput {
  read(): WorktreeSearchData
  /** Wie ein Klick im Reiter „Worktrees“; `null` ist der Hauptordner. */
  open(path: string | null): void
}

/** Die ID des Hauptordners unter den Treffern; ein Pfad ist nie leer. */
const MAIN = ''

interface Item {
  path: string
  name: string
  branch: string | null
  merged: boolean
}

function itemsOf({ messages, git, mainBranch, worktrees }: WorktreeSearchData): Item[] {
  if (!git) return []
  const main = { path: MAIN, name: messages.sidebar.worktreeList.mainFolder, branch: mainBranch, merged: false }
  return [
    main,
    ...worktrees.map(({ path, branch, state }) => ({
      path,
      name: worktreeName(path),
      branch,
      merged: state?.kind === 'merged'
    }))
  ]
}

export function worktreeSource(input: WorktreeSourceInput): SearchSource {
  return {
    id: 'worktrees',
    search(query) {
      const data = input.read()
      return rankedHits(
        itemsOf(data),
        ({ name }) => name,
        query,
        ({ path, branch, merged }, parts) => ({
          id: path,
          source: 'worktrees',
          parts,
          icon: 'branch',
          ...(branch && { context: branch }),
          ...(merged && {
            status: { word: data.messages.environment.worktree.states.merged, tone: 'status-ended' },
            faded: true
          })
        })
      )
    },
    open: (hit) => input.open(hit.id === MAIN ? null : hit.id)
  }
}
