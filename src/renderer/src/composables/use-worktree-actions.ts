/**
 * Was der Kopf der Ansicht und das Menü ⋯ an einem Worktree tun
 * (worktree-management/28): dieselben Einträge aus dem Register mit dem Wort,
 * warum einer gesperrt ist, der eine Schritt darunter und was jeder auslöst.
 * Beim Hauptordner nur die Werkzeuge (worktree-management/31).
 */
import { menuEntries, type Handlers } from '../../../shared/commands'
import {
  mainFolderCommands,
  worktreeMenuCommands,
  type WorktreeMenuCommandId
} from '../../../shared/worktree-menu-commands'
import { worktreeStep } from '../../../shared/git/worktree-step'
import type { WorktreeView } from '../../../shared/git/worktrees'
import { api } from '../app/api'
import { heldLabels, splitStep, worktreeMenuState, type WorktreeActions } from '../sessions/worktree-offers'
import { useWorkflowStateStore } from '../stores/workflow-state'
import { useWorktreePreparationStore } from '../stores/worktree-preparation'
import { useWorktreeManagementStore } from '../stores/worktree-management'
import { useWorktreesStore } from '../stores/worktrees'
import { useMessages } from './use-i18n'
import { useWorktreeOffers } from './use-worktree-offers'

/** Was die Einträge auslösen; beim Hauptordner nur die Werkzeuge. */
type Runs = Handlers<WorktreeMenuCommandId, void>

export function useWorktreeActions(): {
  actionsOf: (worktree: WorktreeView) => WorktreeActions
  runsOf: (path: string) => { readonly [id in WorktreeMenuCommandId]: () => void }
  mainFolderTools: () => WorktreeActions['tools']
  mainFolderRuns: (environmentPath: string) => Runs
} {
  const t = useMessages()
  const store = useWorktreesStore()
  const management = useWorktreeManagementStore()
  const preparation = useWorktreePreparationStore()
  const workflow = useWorkflowStateStore()
  const offersOf = useWorktreeOffers()

  return {
    actionsOf(worktree) {
      const offers = offersOf(worktree)
      const state = worktreeMenuState(worktree, offers, store.offers, api.host.id)
      const entries = heldLabels(menuEntries(worktreeMenuCommands, t.value, state, api.host.id), offers)
      return splitStep(entries, worktreeStep(worktree, offers, workflow.ticketProgressOf(worktree.owner)))
    },
    runsOf: (path) => ({
      'worktree-open-folder': () => void management.openFolder(path),
      'worktree-open-terminal': () => store.openShell(path),
      'worktree-copy-path': () => store.copyPath(path),
      'worktree-merge': () => store.merge(path),
      'worktree-clean-up': () => management.cleanUp(path),
      'worktree-remove-entry': () => management.removeEntry(path),
      'worktree-remove': () => management.removeWorktree(path),
      'worktree-prepare': () => void preparation.open(path)
    }),
    mainFolderTools() {
      const state = { missing: false, merged: false, cleanable: false, removable: false }
      const host = api.host.id
      return menuEntries(mainFolderCommands, t.value, { ...state, host, offers: store.offers }, host)
    },
    mainFolderRuns: (environmentPath) => ({
      'worktree-open-folder': () => void management.openFolder(environmentPath),
      'worktree-open-terminal': () => store.openShell(null),
      'worktree-copy-path': () => store.copyPath(environmentPath)
    })
  }
}
