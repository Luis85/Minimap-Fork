/**
 * Das Löschen von Sandboxen im Zusammenbau (ADR 0045): Woran Minimap eigene Arbeit in einem Ordner erkennt, wie es sie
 * beendet und welche Daten zu ihm gehören. Wer schreibt, ohne dass es hier auffällt, steht in docs/sandbox-loeschen.md.
 */
import type { AbsolutePath } from '../../shared/brands'
import { containsPath, pathPlatformFor } from '../../shared/path-containment'
import type { AppFiles } from '../host'
import type { AgentSessions } from '../ports/agent-provider'
import type { AutopilotLocks } from '../ports/autopilot-locks'
import type { Logger } from '../ports/logger'
import type { WindowRegistry } from '../ports/window-registry'
import type { ProviderRegistry } from '../providers'
import { stopRunning, type StopDependencies } from '../quit'
import {
  createSandboxDeletion,
  createSandboxWorkers,
  type Inside,
  type SandboxChangesOf,
  type SandboxPlace,
  type Sandboxes
} from '../sandbox'
import type { NativeSessions } from '../sessions'
import type { Terminals } from '../terminal'
import type { AppParts } from './app-parts'

/** Was in der App läuft. Entsteht nach den Sandboxen; gefragt wird erst beim Nachsehen und Löschen. */
export interface RunningWork {
  terminals: Terminals
  stop: StopDependencies
  nativeSessions: Pick<NativeSessions, 'inFolders'>
  registry: Pick<WindowRegistry, 'environmentPages'>
  agentProvider: { sessions: Pick<AgentSessions, 'listAgents'> }
  providers: Pick<ProviderRegistry, 'agents'>
  previousWriter: ((path: string) => Promise<boolean>) | undefined
  locks: Pick<AutopilotLocks, 'busy'> | undefined
}

/**
 * Jeder Anbieter für sich: Die gemeinsame Liste der App verschweigt, wenn einer ausfällt. Fehlt Claude Code sicher, hat
 * es keine Sessions; jeder andere Fehler seiner Liste bleibt einer. Gemini nennt ohne sein Programm selbst keine.
 */
function listingsOf({ agentProvider, providers }: RunningWork, claudeMissing: () => Promise<boolean>) {
  const readable = async (sessions: Pick<AgentSessions, 'listAgents'>) => {
    let unreadable = 0
    const listed = await sessions.listAgents({ includeStopped: false, onUnreadable: (count) => (unreadable += count) })
    if (!listed.ok) return { failed: true } as const
    return { failed: false, agents: unreadable === 0 ? listed.value : undefined } as const
  }
  const claude = async () => {
    const read = await readable(agentProvider.sessions)
    if (!read.failed) return read.agents
    return (await claudeMissing()) ? [] : undefined
  }
  const others = providers.agents().flatMap(({ sessions }) => sessions ?? [])
  return [claude, ...others.map((sessions) => async () => (await readable(sessions)).agents)]
}

interface Needs {
  platform: Pick<AppParts['platform'], 'id' | 'claudeMissing'>
  files: AppParts['files']
  sandbox: Pick<AppParts['sandbox'], 'folders' | 'data'>
}

export function sandboxDeletion(
  { platform, files, sandbox }: Needs,
  { appFiles, log, running }: { appFiles: AppFiles; log: Logger; running: () => RunningWork },
  { place, markerOf, changesOf }: { place: SandboxPlace; markerOf: Sandboxes['markerOf']; changesOf: SandboxChangesOf }
) {
  const paths = pathPlatformFor(platform.id)
  const data = sandbox.data(appFiles.file, log, paths)
  const windowIn = (inside: Inside) =>
    running()
      .registry.environmentPages()
      .some(({ environment }) => inside(environment.path))

  const workers = createSandboxWorkers({
    platform: paths,
    resolve: sandbox.folders.resolve,
    listings: () => listingsOf(running(), platform.claudeMissing),
    async heldElsewhere(folder) {
      const { previousWriter, locks, terminals } = running()
      if (await previousWriter?.(folder)) return true
      // Die Sperre des Autopilots sagt nicht, wer sie hält. Ist hier selbst ein Fenster offen, hält das Löschen ohnehin.
      const here: Inside = (path) => path === folder
      return !windowIn(here) && !terminals.isStartingAt(here) && !!locks?.busy(folder)
    },
    own: {
      started({ sessionId, attachId, kind }) {
        const { terminals } = running()
        return (
          terminals.isDirectTerminal(sessionId) ||
          (kind === 'background' && attachId !== undefined && terminals.startedHere(attachId))
        )
      },
      open(inside) {
        const { terminals, nativeSessions } = running()
        return (
          windowIn(inside) ||
          terminals.isStartingAt(inside) ||
          terminals.hasShellsIn(inside) ||
          terminals.directTerminalsIn(inside).length > 0 ||
          nativeSessions.inFolders.isOpen(inside)
        )
      },
      async end(inside) {
        const { terminals, nativeSessions } = running()
        const ended = await Promise.all([
          terminals.closeShellsIn(inside),
          nativeSessions.inFolders.end(inside),
          ...terminals.directTerminalsIn(inside).map(async (id) => !(await terminals.closeTerminal(id)))
        ])
        return ended.every(Boolean)
      },
      stop: async (sessionId) => (await stopRunning(running().stop, sessionId)).ok
    }
  })

  return createSandboxDeletion({
    files,
    folders: sandbox.folders,
    place,
    markerOf,
    workers,
    changesOf,
    async planData(folders: readonly AbsolutePath[]) {
      const forget = await data.plan(folders)
      const inside: Inside = (path) => folders.some((folder) => containsPath(folder, path, paths))
      return async () => {
        // Zuerst das Register: Es hält seine Datei im Speicher und schriebe die Einträge sonst wieder hinein.
        const native = running().nativeSessions.inFolders.forget(inside)
        if ('reason' in native) log.error('sandbox.data', new Error(`native Sessions: ${native.reason}`))
        await forget()
      }
    },
    log
  })
}
