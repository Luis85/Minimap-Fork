/**
 * Anfragen der schreibenden Aktionen der Git-Leiste (ADR 0022, git-integration/04). Die Läufe gehören dem Dienst je
 * Umgebung (git/10); hier steht, was das Fenster dazu beiträgt. Was hier nur liest (Installation,
 * Vorschau des Verwerfens, Sessions im Ordner), fragt seine Operation `git.*` am Tor (git/08).
 */
import type { AbsolutePath } from '../../../../../shared/brands'
import { gitActions } from '../../../../../shared/contract/git-actions'
import {
  gitDiscardPreview,
  gitSessionsInFolder,
  gitWatchRequirement
} from '../../../../../shared/plugins/git/operations'
import { operationRequest } from '../../../../../shared/contract/operation-request'
import { Failed } from '../../../../../shared/failure'
import type { CommitSuggestions, GitActions, GitAuthorization } from '../../../../git'
import { windowQuestions } from '../../../../page/window-question'
import { publish } from '../../../../page/publish'
import { WindowPart, type ScopeOf } from '../../../../page/connection-scope'
import type { Disposable } from '../../../../ports/disposable'
import type { WindowConnection } from '../../../../ports/connection'
import type { WindowRegistry } from '../../../../ports/window-registry'
import { askGate, type AgentOperationParts } from '../../../routes/agent-operations'
import { askSnapshot } from '../../../routes/gate-answers'
import type { AppRouter } from '../../../sender'
import { windowGitRuns } from './window-git-runs'

/** Die Läufe je Umgebung (git/10); eine Instanz je Erweiterung, geteilt mit jedem anderen Aufrufer. */
export interface GitRunServices {
  actions: GitActions
  suggestions: CommitSuggestions
}

export interface GitActionsRouteParts extends GitRunServices {
  authorize?: (...args: [...Parameters<GitAuthorization>, WindowConnection]) => ReturnType<GitAuthorization>
  registry: Pick<WindowRegistry, 'environmentOf'>
  scopeOf: ScopeOf
  /** Womit das Fenster seine Operationen am Tor fragt (git/08). */
  operations: AgentOperationParts
}

export function routeGitActions(
  router: AppRouter,
  { actions, suggestions, registry, scopeOf, operations, authorize }: GitActionsRouteParts
): Disposable {
  const runs = windowGitRuns(actions)
  /** Die Vorschläge der Fenster: je `requestId` Umgebung und Kennung. */
  const suggesting = new Map<string, { page: number; environment: AbsolutePath; id: string }>()
  const cancelSuggestions = (belongs: (page: number) => boolean): void => {
    for (const one of suggesting.values()) if (belongs(one.page)) suggestions.cancel(one.environment, one.id)
  }
  const pageCleanups = new WindowPart<Disposable>()
  /** Bricht laufende Aktionen und Vorschläge dieses Fensters ab, sobald es schließt oder neu lädt. */
  const trackPage = (sender: WindowConnection): void => {
    pageCleanups.of(scopeOf(sender), () => ({
      dispose() {
        runs.cancelPage(sender.pageId)
        cancelSuggestions((page) => page === sender.pageId)
      }
    }))
  }
  const questions = windowQuestions(false)
  const pending = new Map<string, () => void>()
  const askDiscard = askGate(operations, operationRequest(gitDiscardPreview))
  const askSessions = askGate(operations, operationRequest(gitSessionsInFolder))
  const askRequirement = askSnapshot(operations, gitWatchRequirement)
  const route = router.area(gitActions, {
    answer: ({ requestId, confirmed }, sender) => questions.answer(requestId, confirmed, sender),
    requirement: ({ refresh }, sender) => askRequirement({ refresh }, sender),
    discardPreview: async (selection, sender) => {
      const answer = await askDiscard(selection, sender)
      if (!('reason' in answer)) return answer.value.proof
      if (answer.reason === 'no-environment') return null
      throw new Failed('unexpected', answer.reason)
    },
    run: async ({ requestId, action }, sender) => {
      const environment = registry.environmentOf(sender)
      if (!environment) return { ok: false, reason: 'missing' }
      trackPage(sender)
      const scope = scopeOf(sender)
      return runs.run(environment.path, action, {
        page: sender.pageId,
        publishing: (force) => publish(sender, gitActions.publishing, { requestId, force }),
        confirm: (question) => {
          const key = sender.pageId + ':' + requestId
          return questions
            .ask(sender, scopeOf, (id) => {
              pending.set(key, () => questions.answer(id, false, sender))
              publish(sender, gitActions.question, { requestId: id, ...question })
            })
            .finally(() => pending.delete(key))
        },
        current: () => scope.alive && registry.environmentOf(sender)?.path === environment.path,
        ...(authorize && { authorize: (...args: Parameters<GitAuthorization>) => authorize(...args, sender) }),
        requestId,
        output: (data) => publish(sender, gitActions.output, { requestId, data }),
        prompt: () => publish(sender, gitActions.prompt, { requestId })
      })
    },
    input: ({ requestId, data }, sender) => runs.input(sender.pageId, requestId, data),
    resize: ({ requestId, cols, rows }, sender) => runs.resize(sender.pageId, requestId, cols, rows),
    cancel: async ({ requestId }, sender) => {
      runs.cancel(sender.pageId, requestId)
      pending.get(sender.pageId + ':' + requestId)?.()
    },
    // Nur die ergänzende Liste ist entbehrlich. Den Schreiber prüft der Hauptprozess beim Ausführen selbst (`authorize`).
    sessionsInFolder: async (_input, sender) => {
      const answer = await askSessions({}, sender)
      if (!('reason' in answer)) return answer.value.sessions
      if (answer.reason === 'no-environment') return null
      if (answer.reason === 'preview-unavailable') return answer.reason
      throw new Failed('unexpected', answer.reason)
    },
    suggestCommit: async ({ requestId }, sender) => {
      const environment = registry.environmentOf(sender)
      if (!environment) return { ok: false, reason: 'no-repo' }
      trackPage(sender)
      const { id, done } = suggestions.start(environment.path)
      const key = sender.pageId + ':' + requestId
      suggesting.set(key, { page: sender.pageId, environment: environment.path, id })
      return done.finally(() => suggesting.delete(key))
    },
    cancelSuggest: async ({ requestId }, sender) => {
      const one = suggesting.get(sender.pageId + ':' + requestId)
      if (one) suggestions.cancel(one.environment, one.id)
    }
  })
  return {
    dispose() {
      route.dispose()
      runs.dispose()
      for (const cancel of pending.values()) cancel()
      cancelSuggestions(() => true)
    }
  }
}
