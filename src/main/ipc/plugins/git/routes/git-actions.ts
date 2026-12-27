/**
 * Anfragen der schreibenden Aktionen der Git-Leiste (ADR 0022, git-integration/04). Was hier nur liest (Installation,
 * Vorschau des Verwerfens, Sessions im Ordner), fragt seine Operation `git.*` am Tor (git/08).
 */
import type { PromptTextOf } from '../../../../../shared/prompts/text-of'
import type { AbsolutePath } from '../../../../../shared/brands'
import { gitActions } from '../../../../../shared/contract/git-actions'
import { needsSessionGuard } from '../../../../../shared/git/git-actions'
import {
  gitDiscardPreview,
  gitSessionsInFolder,
  gitWatchRequirement
} from '../../../../../shared/plugins/git/operations'
import { operationRequest } from '../../../../../shared/contract/operation-request'
import { Failed } from '../../../../../shared/failure'
import { sameFolder, type PathPlatform } from '../../../../../shared/path-containment'
import { createCommitSuggest, createGitActions, type GitAuthorization, type GitCheckoutWatch } from '../../../../git'
import { windowQuestions } from '../../../../page/window-question'
import { publish } from '../../../../page/publish'
import { WindowPart, type ScopeOf } from '../../../../page/connection-scope'
import type { Disposable } from '../../../../ports/disposable'
import type { GitCli } from '../../../../ports/git-cli'
import type { GitFiles } from '../../../../ports/git-files'
import type { HostPlatform } from '../../../../ports/host-platform'
import type { UnattendedAccount } from '../../../../ports/unattended-account'
import type { CliCalls } from '../../../../ports/agent-cli'
import type { WindowConnection } from '../../../../ports/connection'
import type { PtyPort } from '../../../../ports/pty'
import type { WindowRegistry } from '../../../../ports/window-registry'
import { askGate, type AgentOperationParts } from '../../../routes/agent-operations'
import { askSnapshot } from '../../../routes/gate-answers'
import type { AppRouter } from '../../../sender'

export interface GitActionsRouteParts {
  authorize?: (...args: [...Parameters<GitAuthorization>, WindowConnection]) => ReturnType<GitAuthorization>
  gitCli: GitCli
  gitFiles: GitFiles
  pty: Pick<PtyPort, 'spawn'>
  platform: Pick<HostPlatform, 'gitTerminal'>
  /** Der Startdienst für den Commit-Vorschlag (`claude.commit-suggestion`, cli-aufrufe/03). */
  claudeCalls: Pick<CliCalls, 'pipes' | 'start' | 'forAccount'>
  /** Der Vorschlag läuft im Standardkonto des Ordners und nie in einem anderen (mehrere-konten/08). */
  unattendedAccount: Pick<UnattendedAccount, 'of' | 'stopIn'>
  pathPlatform: PathPlatform
  registry: Pick<WindowRegistry, 'environmentOf' | 'environmentPages'>
  scopeOf: ScopeOf
  checkouts: Pick<GitCheckoutWatch, 'refreshGitCheckout'>
  /** Womit das Fenster seine Operationen am Tor fragt (git/08). */
  operations: AgentOperationParts
  /** Die Prompttexte für den Commit-Vorschlag (cli-aufrufe/22). */
  promptText: PromptTextOf
}

export function routeGitActions(
  router: AppRouter,
  {
    gitCli,
    gitFiles,
    pty,
    platform,
    claudeCalls,
    unattendedAccount,
    pathPlatform,
    registry,
    scopeOf,
    checkouts,
    operations,
    authorize,
    promptText
  }: GitActionsRouteParts
): Disposable {
  /** Nach einer Aktion: Der Wächter dieses Ordners liest den Zustand des Checkouts gleich neu, für alle, die ihm folgen. */
  const refresh = (folder: AbsolutePath): void => {
    const shown = new Set(registry.environmentPages().map(({ environment }) => environment.path))
    for (const open of new Set([folder, ...shown]))
      if (sameFolder(open, folder, pathPlatform)) checkouts.refreshGitCheckout(open)
  }
  const actions = createGitActions({
    cli: gitCli,
    files: gitFiles,
    visible: { pty, gitTerminal: () => platform.gitTerminal() },
    refresh,
    platform: pathPlatform
  })
  const suggest = createCommitSuggest({
    cli: gitCli,
    files: gitFiles,
    calls(folder) {
      const account = unattendedAccount.of(folder)
      const off = account && unattendedAccount.stopIn(folder, account)
      if (off) return { reason: off }
      return account && (claudeCalls.forAccount?.(account) ?? claudeCalls)
    },
    promptText,
    platform: pathPlatform
  })
  const pageCleanups = new WindowPart<Disposable>()
  /** Bricht laufende Aktionen und Vorschläge dieses Fensters ab, sobald es schließt oder neu lädt. */
  const trackPage = (sender: WindowConnection): void => {
    pageCleanups.of(scopeOf(sender), () => ({
      dispose() {
        actions.cancelPage(sender.pageId)
        suggest.cancelPage(sender.pageId)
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
      if (!authorize && needsSessionGuard(action.kind)) return { ok: false, reason: 'refused' }
      trackPage(sender)
      const scope = scopeOf(sender)
      return actions.run(environment.path, action, {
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
    input: ({ requestId, data }, sender) => actions.input(sender.pageId, requestId, data),
    resize: ({ requestId, cols, rows }, sender) => actions.resize(sender.pageId, requestId, cols, rows),
    cancel: async ({ requestId }, sender) => {
      actions.cancel(sender.pageId, requestId)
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
      return suggest.suggest(environment.path, sender.pageId, requestId)
    },
    cancelSuggest: async ({ requestId }, sender) => suggest.cancel(sender.pageId, requestId)
  })
  return {
    dispose() {
      route.dispose()
      actions.dispose()
      for (const cancel of pending.values()) cancel()
      suggest.dispose()
    }
  }
}
