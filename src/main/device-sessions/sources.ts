/**
 * Was die Fernsteuerung vom übrigen Hauptprozess braucht. Der Zusammenbau der Routen (`src/main/ipc/routes/all.ts`)
 * füllt es; hier stehen nur Typen.
 */
import type * as v from 'valibot'
import type { DeviceNotice } from '../../shared/agent-api/devices'
import type { CertificateChange } from '../../shared/agent-api/remote-certificate'
import type {
  devicesAcceptCertificate,
  devicesRevoke,
  devicesRevokeAll,
  devicesSetRights
} from '../../shared/agent-api/operations/manage-paired-devices'
import type { OperationAnswer } from '../../shared/contract/operation-request'
import type { RemoteDevice, RemoteUnsaved } from '../../shared/remote'
import type { AbsolutePath } from '../../shared/brands'
import type { ImplOf } from '../../shared/capabilities'
import type { Environment } from '../../shared/environment'
import type { PathPlatform } from '../../shared/path-containment'
import type { PromptTextOf } from '../../shared/prompts/text-of'
import type { WindowConnection } from '../ports/connection'
import type { Logger } from '../ports/logger'
import type { CertificateTrust, PairedDevices, RemoteControl } from '../ports/remote-control'
import type { WindowRegistry } from '../ports/window-registry'
import type { NativeSessions, Sessions } from '../sessions'
import type { Terminals } from '../terminal'

/** Ein nativer Chat, wie der Session-Manager ihn führt. */
export type NativeItem = Extract<ReturnType<NativeSessions['find']>, { value: unknown }>['value']

export type PullViews = ImplOf<'pull-request-view', 'main'>
export type PullSessions = ImplOf<'pull-request-sessions', 'main'>

/** `setup`: Die Befehle der Vorbereitung brauchen eine Zustimmung. `branch`: der Worktree, der dabei entstand und bleibt. */
export type NewChatWorktree = { path: string; branch: string } | { reason: 'setup' | 'worktree'; branch?: string }

/** Neue Worktrees für Starts ohne Dialog; gebunden an ein Fenster des Projekts, das der Aufrufer nennt. */
export interface ChatWorktrees {
  available(root: AbsolutePath): Promise<boolean>
  create(
    root: AbsolutePath,
    start: { providerId: string; page: WindowConnection; current: () => boolean }
  ): Promise<NewChatWorktree>
}

interface RemoteStartSources {
  /** Das Standardkonto des Ordners für Claude, wie bei jedem Start ohne Wahl eines Kontos. */
  account(root: AbsolutePath): string | undefined
  worktrees: ChatWorktrees
}

/** Die Uhr des Rechners; Tests geben eine eigene, statt zu warten. */
interface Clock {
  now(): number
  wait(ms: number): Promise<void>
}

/** Die gekoppelten Geräte des Kerns (`src/main/agent-api/paired-devices.ts`): für den Server und zum Auflisten. */
export interface RemoteDeviceStock extends PairedDevices {
  list(): RemoteDevice[]
  notices(): readonly DeviceNotice[]
  unsaved(): RemoteUnsaved['reason'] | undefined
  save(): Promise<void> | undefined
  /** Der Abgleich mit dem Journal der Erteilungen. */
  check(): Promise<void>
}

/** Das bekannte Zertifikat des Kerns (`src/main/agent-api/remote-certificate.ts`): für den Server und das Fenster. */
export interface RemoteCertificateStock extends CertificateTrust {
  waiting(): CertificateChange | undefined
}

/** Womit ein Fenster Geräte ändert: die Operationen `devices.*` am Tor, gerufen als der Nutzer an ihm. */
export interface DeviceAdmin {
  setRights(input: v.InferInput<(typeof devicesSetRights)['input']>): Promise<OperationAnswer<typeof devicesSetRights>>
  revoke(device: string): Promise<OperationAnswer<typeof devicesRevoke>>
  revokeAll(): Promise<OperationAnswer<typeof devicesRevokeAll>>
  acceptCertificate(fingerprint: string): Promise<OperationAnswer<typeof devicesAcceptCertificate>>
}

export interface RemoteSources {
  screenChanges(): { on(listener: () => void): { dispose(): void }; emit(): void }
  clock: Clock
  /** Der lokale Server; fehlt er, lässt sich nichts freigeben. */
  host?: RemoteControl | undefined
  /** Fehlen sie, lässt sich nichts freigeben. */
  dataFolder?: Pick<import('../ports/data-folder').DataFolder, 'closed' | 'credentials'> | undefined
  deviceGate?: import('../ports/device-gate').DeviceGate | undefined
  devices?: RemoteDeviceStock | undefined
  /** Fehlt es, lässt sich nichts freigeben. */
  certificate?: RemoteCertificateStock | undefined
  profile: string
  pathPlatform: PathPlatform
  registry: Pick<WindowRegistry, 'environmentPages'>
  /** Die zuletzt geöffneten Projekte, für die Namen der geschlossenen. */
  recentEnvironments(): readonly Environment[]
  permitted(root: string, cwd: string, model?: string, instanceId?: string): boolean
  /** Was ein Start vom Handy braucht (remote-control/10). */
  start: RemoteStartSources
  /** Wer die Pull Requests anbietet (remote-control/12), bei jeder Frage neu gelesen; ohne Anbieter nichts. */
  pulls: () => PullViews | undefined
  /** Wer ihre Worktrees und Sessions kennt (remote-control/13), ebenso. */
  pullSessions: () => PullSessions | undefined
  /** Die Prompttexte aus dem einen Dienst, für die Übergabe an einen neuen Chat (remote-control/11). */
  promptText: PromptTextOf
  log: Pick<Logger, 'info' | 'warn' | 'error'>
  list: Pick<
    Sessions,
    | 'onListed'
    | 'keepWatching'
    | 'sessionInEnvironment'
    | 'listedNow'
    | 'environmentList'
    | 'runningElsewhere'
    | 'listedAfresh'
    | 'cwdInEnvironment'
    | 'sessionHistory'
  >
  terminals: Pick<
    Terminals,
    'observeOutput' | 'terminalForInput' | 'terminalOwner' | 'beginPrompt' | 'endPrompt' | 'isChanging'
  > &
    Partial<Pick<Terminals, 'inputRevision' | 'currentWriter'>>
}
