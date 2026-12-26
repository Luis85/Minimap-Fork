import type { CoreFields } from '../core-fields'
/**
 * Haupt-Teil der festen Kern-Erweiterung Git (architecture/130, Plan E3): Er meldet die Bereiche `git`,
 * `gitActions` und `gitBar` mit den alten Kanälen an und besitzt die Wächter von Branch und Checkout je Umgebung
 * (`provides`, beim ersten Gebrauch, erweiterungen/19; sie enden mit ihm), trägt die Operationen `git.*` bei (git/08, git/12, git/13) und meldet aus den Wächtern die Ereignisse `git.*` (`./events.ts`, architecture/131). Was Worktrees hält, mit einer laufenden Vorbereitung (`worktreeHolds`), baut
 * `routeAll` einmal für sie und die Erweiterung Worktrees: Eine Erweiterung importiert keine andere, auch nicht für
 * den Typ ihres Dienstes. `GitCli` und `GitFiles` bleiben Ports des Kerns; Anlegen und Vorbereiten von Worktrees für
 * Sessions und Autopilot bleiben bei ihren Besitzern im Zusammenbau.
 */
import { pathPlatformFor } from '../../../../shared/path-containment'
import {
  createBranchWatch,
  createCheckoutWatch,
  createGitReading,
  createGitStreams,
  createWorktreeReading
} from '../../../git'
import type { ConnectionScopes } from '../../../page/connection-scope'
import type { DialogHost } from '../../../ports/host-dialog'
import type { ShellHost } from '../../../ports/host-shell'
import type { HostPlatform } from '../../../ports/host-platform'
import type { NativeFolders } from '../../../ports/native-folders'
import type { PreviewFields } from '../../../ports/preview-fields'
import type { Sessions } from '../../../sessions'
import type { Prompts } from '../../../prompts'
import { routeGit, type WorktreeRouteParts } from './routes/git'
import { routeGitBarAreas } from './routes/git-bar-routes'
import type { GitActionsRouteParts } from './routes/git-actions'
import { gitWriterAuthorization } from './routes/git-writer'
import type { AgentOperationParts } from '../../routes/agent-operations'
import type { WorktreeHoldChecks } from '../../routes/worktree-holds'
import type { CoreContext } from '../core-context'
import { gitWithContract } from '../../../../shared/plugins/git/contract'
import { defineMainPlugin } from '../define'
import { createGitEvents } from './events'
import { gitHandlers } from './operations'
import { showHandlers } from './show-operations'
import { worktreeHandlers } from './worktree-operations'
import { SealedGit, type GitInternals } from './service'
import { followLinkedCheckouts } from './worktree-checkouts'

/** Was der Teil aus dem Zusammenbau braucht (`core`); `routeAll` prüft beim Übersetzen, dass es da ist. */
interface GitCore {
  pty: GitActionsRouteParts['pty']
  platform: GitActionsRouteParts['platform'] & Pick<HostPlatform, 'id' | 'gitSupport'>
  registry: GitActionsRouteParts['registry'] & WorktreeRouteParts['registry']
  scopes: Pick<ConnectionScopes, 'scopeOf'>
  reviewProfile: WorktreeRouteParts['reviewProfile']
  /** Darf eine Vorbereitung Befehle aus dem Repo ausführen (Q34); `routeAll` gibt die Richtlinie der Anbieter. */
  setupAllowed: NonNullable<WorktreeRouteParts['setupAllowed']>
  /** Die Vorschau in den Feldern der Fenster, für `git.show-worktree-file` (git/13). */
  previewFields: PreviewFields
  system: { shell: Pick<ShellHost, 'openPath'>; dialog: Pick<DialogHost, 'message'> }
  list: Pick<Sessions, 'environmentSessions'>
  nativeSessions: Pick<NativeFolders, 'claimWriter'>
  /** „Vorbereiten“ und was Worktrees hält, geteilt mit der Erweiterung Worktrees: eine Instanz je `routeAll`. */
  worktreeHolds: WorktreeHoldChecks
  /** Womit ein Fenster die Operationen dieser Erweiterung am Tor fragt (git/08). */
  agentGate: AgentOperationParts['gate']
  /** Der Startdienst über `claude` für den Commit-Vorschlag (cli-aufrufe/03). */
  claudeCalls: GitActionsRouteParts['claudeCalls']
  unattendedAccount: GitActionsRouteParts['unattendedAccount']
  /** Die Prompttexte in der Sprache der App (cli-aufrufe/22). */
  prompts: Pick<Prompts, 'filled'>
}

/** Die lesenden Fragen über den Adaptern der Erweiterung; ohne Prüfstand (Tests) gilt Git als nicht nutzbar. */
function gitReadingOf({ cli, files, worktrees }: GitInternals, { platform, list }: GitCore) {
  const unusable = { state: 'unusable', file: null, version: null } as const
  return createGitReading({
    ...{ cli, files, worktrees, platform: pathPlatformFor(platform.id) },
    installation: async (refresh) => (await platform.gitSupport?.check(refresh)) ?? unusable,
    onInstallation: (listener) => platform.gitSupport?.onChange?.(listener) ?? { dispose: () => undefined },
    sessions: (environment) => list.environmentSessions(environment, { fresh: true })
  })
}

/** Der Haupt-Teil über den privaten Adaptern; gebunden wird er in der Liste (`mainPlugins`), denn er trägt Handler in sich. */
export function gitMain(sealed: SealedGit) {
  const internals = SealedGit.open(sealed)
  return defineMainPlugin(gitWithContract, {
    fields: {
      pty: true,
      platform: true,
      registry: true,
      scopes: { scopeOf: true },
      reviewProfile: true,
      setupAllowed: true,
      previewFields: true,
      system: { shell: { openPath: true }, dialog: { message: true } },
      list: { environmentSessions: true },
      nativeSessions: { claimWriter: true },
      worktreeHolds: true,
      claudeCalls: true,
      unattendedAccount: { of: true, stopIn: true },
      prompts: { filled: true },
      agentGate: true
    } satisfies CoreFields<GitCore>,
    contributes: {
      environmentOpened({ provided }, root) {
        const following = provided.checkouts.follow(root)
        return {
          dispose() {
            // Erst die Ströme: Danach folgt niemand mehr, und kein Wächter der Umgebung bleibt.
            provided.streams.environmentClosed(root)
            following.dispose()
          }
        }
      }
    },
    // Die Wächter von Branch und Checkout je Umgebung: einmal je Start, sie enden mit der Erweiterung. Was sie und der
    // Beobachter der Worktrees sehen, meldet sie als `git.*` (architecture/131).
    provides: (scope: CoreContext<GitCore, Record<never, never>, typeof gitWithContract>) => {
      const events = scope.own(createGitEvents(scope))
      scope.own(followLinkedCheckouts(internals.worktrees, internals.files, events))
      const { cli, files, worktrees, setupApprovals: approvals, reviews } = internals
      const checkouts = scope.own(createCheckoutWatch({ cli, files }, events))
      const branches = scope.own(createBranchWatch(files, checkouts))
      const { platform: host } = scope.core
      // Ein inzwischen installiertes oder entferntes Git zeigt sich gleich, nicht erst einem neuen Fenster.
      const installed = host.gitSupport?.onChange?.(() => checkouts.installationChanged())
      if (installed) scope.own(installed)
      const read = { cli, files, worktrees, platform: pathPlatformFor(host.id) }
      return {
        checkouts,
        streams: scope.own(createGitStreams({ ...read, branches, checkouts })),
        reading: gitReadingOf(internals, scope.core),
        previewFields: scope.core.previewFields,
        worktreeReading: createWorktreeReading({ ...read, approvals, reviews })
      }
    },
    operations: ({ provided }) => ({
      ...gitHandlers(provided.reading),
      ...worktreeHandlers(provided),
      ...showHandlers(provided)
    }),
    routes: (router, { core: parts }, { provided }) => {
      const { files: gitFiles, cli: gitCli, worktrees, setupApprovals } = internals
      const { registry, system } = parts
      const { scopeOf } = parts.scopes
      const pathPlatform = pathPlatformFor(parts.platform.id)
      const operations = { gate: parts.agentGate, registry, scopeOf }
      const { gitActions, gitBar } = routeGitBarAreas(router, {
        authorize: gitWriterAuthorization(parts.nativeSessions, system.dialog, gitCli),
        gitCli,
        gitFiles,
        pty: parts.pty,
        platform: parts.platform,
        pathPlatform,
        registry,
        scopeOf,
        checkouts: provided.checkouts,
        operations,
        claudeCalls: parts.claudeCalls,
        unattendedAccount: parts.unattendedAccount,
        promptText: (id) => parts.prompts.filled(id)
      })
      return {
        git: routeGit(router, {
          registry,
          lookUps: { operations, worktrees, checkouts: provided.checkouts },
          reviewProfile: parts.reviewProfile,
          worktrees,
          shell: system.shell,
          holds: parts.worktreeHolds,
          approvals: setupApprovals,
          setupAllowed: parts.setupAllowed
        }),
        gitActions,
        gitBar
      }
    }
  })
}
