import type { AutopilotProfile } from '../ports/autopilot-profile'
import type { GitHubClient } from '../ports/github-client'
import type { IncrementReader } from '../ports/increment-plan'
import type { NativeFolders } from '../ports/native-folders'
import type { AbsolutePath } from '../../shared/brands'
/**
 * Baut die Wächter des Autopilots (always-on-agents/04) aus den Teilen des
 * Zusammenbaus. Eigene Datei, damit `compose.ts` nicht wächst. Der Wächter
 * beobachtet nichts selbst: Er hört auf die Meldungen von Board, Worktrees und
 * Sessions. Ein Fenster, dessen Board einen Stand bekommt, hält den Wächter
 * seines Ordners am Leben, bis es schließt oder neu lädt. `autopilotWiring` baut
 * davor den Start ohne Klick (always-on-agents/03, `unattended-start-parts.ts`).
 */
import type { PluginContributions } from '../ipc/plugins/contributions'
import type { GitAutomation } from '../ipc/plugins/git-assembly'
import type { GitWorktrees } from '../ports/git'
import type { HeadlessRun } from './headless'
import type { AutopilotLocks } from '../ports/autopilot-locks'
import { createPullRequests, incrementReader, type PrParts } from '../pull-requests'
import {
  automaticLimit,
  cleanupOwned,
  ownedWorktrees,
  createAutopilot,
  askedQuestions,
  decidingSessions,
  resumedSessions,
  unsentDecisions,
  type UnattendedStart
} from '../autopilot'
import type { ProviderRegistry } from '../providers'
import type { NativeSessions, Sessions } from '../sessions'
import { startSettingsOf } from '../../shared/autopilot/config'
import { continuedLimit } from '../../shared/autopilot/limit-wait'
import { startInstance } from '../../shared/autopilot/unattended-start'
import { startNeed } from './autopilot-account'
import type { ClaudeCli } from '../ports/claude-cli'
import type { Accounts } from '../ipc/routes/accounts'
import { ticketClaim } from '../../shared/autopilot/queue'
import { sessionLookup } from '../../shared/workflow/board'
import type { Ticket } from '../../shared/workflow/model'
import { autopilot as contract } from '../../shared/contract/autopilot'
import { pathPlatformFor, sameFolder, type PathPlatform } from '../../shared/path-containment'
import { publish } from '../page/publish'
import type { ScopeOf } from '../page/connection-scope'
import type { BoardConfig } from '../ports/board-config'
import type { Disposable } from '../ports/disposable'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { HostPlatform } from '../ports/host-platform'
import type { Logger } from '../ports/logger'
import { processLanguage } from '../../shared/i18n/current'
import { setFeatureAutopilot, workflowConfigOf, type Board } from '../workflow'
import { unattendedStartOf, type UnattendedStartParts } from './unattended-start-parts'

export function incrementsOf(
  parts: Pick<PrParts, 'files' | 'git' | 'workContexts' | 'ports'>,
  profile: { pullRequests: PrParts['prProfile']; workflows: PrParts['workflows'] }
) {
  const sources = { ...parts, prProfile: profile.pullRequests, workflows: profile.workflows }
  return incrementReader(sources, createPullRequests(sources), automaticLimit)
}

interface AutopilotParts {
  accountLimits: Pick<ProviderRegistry['quota'], 'limitsOf' | 'onRead'>
  /** Dasselbe Standardkonto wie beim Start (`unattended-start-parts.ts`): Sein Limit hält den Autopiloten an. */
  accountOf(root: string): ReturnType<UnattendedStartParts['accountOf']>
  cli: Pick<ClaudeCli, 'checkStart'>
  /** Jede Änderung an den Konten, etwa eine Anmeldung: Ein wartender Autopilot prüft seines dann neu. */
  accountsChanged: Accounts['onChanged']
  github: Pick<GitHubClient, 'remotePulls'>
  increments: IncrementReader
  terminals: Pick<import('../terminal').Terminals, 'isStartingIn' | 'isResuming' | 'shellFolders'>
  automation: GitAutomation
  locks?: AutopilotLocks | undefined
  headless?: HeadlessRun | undefined
  /** Stellt die Rückfrage eines Laufs in der Inbox, und ob sie es gerade kann: Ist sie aus, wartet kein Lauf. */
  questionAsks?: Pick<PluginContributions, 'askAutopilotQuestion' | 'asksAutopilotQuestions'> | undefined
  platform: Pick<HostPlatform, 'id'>
  pilotProfile: AutopilotProfile
  boardConfig: BoardConfig
  files: EnvironmentFiles
  start: UnattendedStart
  board: Pick<Board, 'read' | 'watch' | 'state'>
  worktrees: Pick<GitWorktrees, 'cleanUpAutomatic' | 'viewsOf' | 'hasViews' | 'onViewsChanged' | 'ticketWorktree'>
  sessions: Pick<Sessions, 'markAutomatic' | 'environmentSessions'>
  activity: ReturnType<typeof autopilotSessions>
  scopeOf: ScopeOf
  log: Pick<Logger, 'error'>
  /** Ein Stand ging an die Fenster; der Tray der App liest den Autopilot neu (app-rahmen/78). */
  changed?(): void
}

/** Die Wächter und ihre Anmeldungen; der Abbau meldet ab und beendet jeden Wächter. */
function autopilotOf({
  accountLimits,
  accountOf,
  cli,
  accountsChanged,
  github,
  increments,
  terminals,
  automation,
  locks,
  headless,
  questionAsks,
  platform,
  pilotProfile,
  boardConfig,
  files,
  start,
  board,
  worktrees,
  sessions,
  activity,
  scopeOf,
  log,
  changed
}: AutopilotParts) {
  const pathPlatform = pathPlatformFor(platform.id)
  const { runs, store } = pilotProfile
  // Ohne Fenster gibt es kein „Fortsetzen“: Der Aufruf des Nutzers beendet ein Warten ohne Zeitpunkt (mehrere-konten/10).
  if (headless) {
    const { limit, continuedAt, ...memory } = store.memory(headless.root)
    if (limit) store.saveMemory(headless.root, { ...memory, ...continuedLimit({ limit, continuedAt }, Date.now()) })
  }
  const autopilot = createAutopilot({
    increments,
    limitOf(root, config) {
      const instance = startInstance(startSettingsOf(config), accountOf(root))
      return instance === undefined ? undefined : { instance, ...accountLimits.limitsOf(instance) }
    },
    accountNeed: startNeed({ accountOf, cli }),
    merged: automation.merged,
    afterFetch: async (root, remote, active) => {
      const cleanupEnabled = () => active() && (headless?.config ?? store.config(root)).cleanupMerged
      const trees = ownedWorktrees(worktrees.viewsOf(root))
      const issues = await automation.advance(
        remote,
        trees,
        await activity.sessionsOf(root, true),
        pathPlatform,
        active,
        () => headless?.synced?.('advanced')
      )
      if (cleanupEnabled()) {
        await cleanupOwned(
          root,
          trees.filter((tree) => !issues.has(tree.path)),
          runs,
          pathPlatform,
          () => activity.sessionsOf(root, true),
          async (tree) => {
            if (!tree.head || !tree.branch || !cleanupEnabled()) return false
            return worktrees.cleanUpAutomatic(
              root,
              tree.path,
              { branch: tree.branch, head: tree.head },
              { sessions, terminals, end: async () => 'failed' }
            )
          }
        )
      }
      return issues
    },
    synced: (_root, event) => headless?.synced?.(event),
    sync: (root, active) => automation.sync(root, active, github.remotePulls),
    // Ohne Fenster hält prepareProcess die Sperre bereits bis zum Prozessende.
    locks: headless ? undefined : locks,
    start: start.start,
    store: headless ? { ...store, config: () => ({ ...headless.config, on: true }) } : store,
    runs,
    workflowConfigOf: (environmentPath) => workflowConfigOf({ boardConfig, files }, environmentPath),
    boardOf: (environmentPath, root) => board.read(environmentPath, root),
    worktreesOf: (environmentPath) =>
      worktrees.hasViews(environmentPath) ? worktrees.viewsOf(environmentPath) : undefined,
    sessionsOf: activity.sessionsOf,
    ticketWorktree: (environmentPath, ticket) => worktrees.ticketWorktree(environmentPath, ticket),
    markAutomatic: (sessionId) => sessions.markAutomatic(sessionId),
    // Wessen Session wartet auf eine Entscheidung (Q94)? Dieselben Läufe wie beim Koordinator der Inbox.
    // Ohne Fenster zählen offene Rückfragen immer: Ob die App sie gerade stellt, weiß die Kommandozeile nicht.
    decidingSessions: (root) =>
      decidingSessions(
        pilotProfile.decisions,
        root,
        headless || (questionAsks?.asksAutopilotQuestions() ?? true) ? pilotProfile.questions : undefined
      ),
    resumedSessions: (root) => resumedSessions(pilotProfile.decisions, root, pilotProfile.questions, Date.now()),
    unsentDecisions: (root) => unsentDecisions(pilotProfile.decisions, root, pilotProfile.questions),
    askedQuestions: (root) => askedQuestions(pilotProfile.questions, root),
    // Ohne Fenster könnte niemand antworten: Der Lauf endet wie bisher mit *Frage offen* (agent-inbox/13).
    askQuestion: headless ? undefined : questionAsks?.askAutopilotQuestion,
    // Der Umzug der lokalen Auswahl (always-on-agents/20, Q109) markiert über den Schreibweg der Spec.
    markFeatures: async (environmentPath, features) =>
      setFeatureAutopilot(
        {
          state: board.state,
          files,
          environmentPath,
          config: await workflowConfigOf({ boardConfig, files }, environmentPath),
          language: processLanguage()
        },
        { autopilot: true, features }
      ),
    publish: (page, state) => {
      if (headless) return headless.changed(state)
      publish(page, contract.changed, state)
      changed?.()
    },
    whenClosed: (page, closed) => void scopeOf(page).own({ dispose: closed }),
    now: Date.now,
    platform: pathPlatform,
    log
  })
  const listeners: Disposable[] = [
    board.watch.onSnapshot((environmentPath, page) => autopilot.attach(environmentPath, page)),
    worktrees.onViewsChanged((environmentPath) => autopilot.touch(environmentPath)),
    accountLimits.onRead(autopilot.limitsChanged),
    accountsChanged(autopilot.accountsChanged),
    // Bei jedem Lesen der Liste; der Wächter liest nur bei geändertem Fingerabdruck (Q47).
    activity.onListed((environmentPath) => void autopilot.sessionsListed(environmentPath))
  ]
  return {
    autopilot,
    dispose(): void {
      for (const listener of listeners) listener.dispose()
      autopilot.dispose()
    }
  }
}

/** Was Start ohne Klick und Wächter gemeinsam brauchen; die Teile, die beide anders lesen, stehen in `AutopilotOwners`. */
type SharedParts = { nativeFolders: NativeFolders } & Omit<
  UnattendedStartParts,
  'sessionIdOf' | 'markAutomatic' | 'board' | 'worktrees'
> &
  Omit<AutopilotParts, 'start' | 'board' | 'worktrees' | 'sessions' | 'activity'>

/** Nur die aktuelle, erneut geprüfte Arbeitskopie darf einen weiteren Schreiber bekommen. */
export async function reserveAutomaticFolder(
  folders: NativeFolders,
  root: AbsolutePath,
  cwd: AbsolutePath,
  platform: PathPlatform
) {
  const list = await folders.list(root)
  if ('reason' in list) return
  const folder = list.value.find((item) => sameFolder(item.path, cwd, platform))
  if (!folder || folder.busy) return
  const lease = await folders.claim(root, folder.key, true)
  if ('reason' in lease) return
  if (sameFolder(lease.value.path, cwd, platform)) return lease.value
  lease.value.dispose()
}

/** Board, Sessions und Worktrees, aus denen Start und Wächter je ihren Teil nehmen. */
interface AutopilotOwners {
  board: AutopilotParts['board'] & { state: UnattendedStartParts['board'] }
  sessions: AutopilotParts['sessions'] &
    Pick<Sessions, 'sessionIdOfAttachId' | 'environmentSessions' | 'statusKnown' | 'onListed' | 'holdBackground'>
  nativeSessions: Pick<NativeSessions, 'overview'>
  worktrees: AutopilotParts['worktrees'] & UnattendedStartParts['worktrees']
}

/** Keine eigene Sessionliste. Nach der Terminalabfrage gilt jeweils der aktuelle Stand der nativen Chats. */
export function autopilotSessions(
  terminal: Pick<Sessions, 'environmentSessions' | 'statusKnown' | 'onListed'>,
  native: Pick<NativeSessions['overview'], 'list' | 'onChanged'>
) {
  async function sessionsOf(root: AbsolutePath, fresh = false, verify?: () => Promise<boolean>) {
    if (!terminal.statusKnown()) return undefined
    const listed = await terminal.environmentSessions(root, { fresh })
    if (verify && !(await verify())) return undefined
    const overview = native.list(root)
    if (overview.unavailable || !terminal.statusKnown()) return undefined
    const rows = [...listed, ...overview.sessions]
    // Zwei Anbieter mit derselben ID erlauben keine eindeutige Zuordnung.
    if (new Set(rows.map(({ id }) => id)).size !== rows.length) return undefined
    return rows
  }
  function onListed(listener: (root: AbsolutePath) => void) {
    const terminals = terminal.onListed(listener)
    const chats = native.onChanged(listener)
    return {
      dispose() {
        terminals.dispose()
        chats.dispose()
      }
    }
  }
  async function ticketAvailable(root: AbsolutePath, ticket: Ticket, verify?: () => Promise<boolean>) {
    if (!ticket.sessions.length) return verify?.() ?? true
    // Nach der langsamen Terminalabfrage die Dateien prüfen und zuletzt synchron die Chats lesen.
    const sessions = await sessionsOf(root, true, verify)
    return !!sessions && !ticketClaim(ticket, sessionLookup(sessions))
  }
  return { sessionsOf, onListed, ticketAvailable }
}

/**
 * Der Start ohne Klick (always-on-agents/03) mit denselben Teilen wie der Start
 * aus dem Dialog, dazu die Wächter (`autopilotOf`). `expose`: nur der E2E-Einstieg.
 */
export function autopilotWiring(
  parts: SharedParts,
  { board, sessions, nativeSessions, worktrees }: AutopilotOwners,
  expose?: (start: UnattendedStart) => void
) {
  const { nativeFolders, ...shared } = parts
  const activity = autopilotSessions(sessions, nativeSessions.overview)
  const start = unattendedStartOf({
    ...shared,
    ticketAvailable: activity.ticketAvailable,
    claimAutomationFolder: (root, cwd) =>
      reserveAutomaticFolder(nativeFolders, root, cwd, pathPlatformFor(parts.platform.id)),
    board: board.state,
    worktrees,
    sessionIdOf: sessions.sessionIdOfAttachId,
    holdBackground: sessions.holdBackground,
    markAutomatic: sessions.markAutomatic
  })
  expose?.(start)
  return autopilotOf({ ...parts, start, board, worktrees, sessions, activity })
}
