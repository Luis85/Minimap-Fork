/** Update-Feed und Paketinstallation. Der Dienst entscheidet, wann geprüft und wann installiert werden darf. */
import type { UpdateReason, UpdateRelease } from '../../shared/updates/types'

type Result<T> = Promise<{ value: T } | { reason: UpdateReason }>

export type ProcessFailure = 'timeout' | 'unreadable' | 'failed'

export interface Updater {
  readonly missedVersion?: string | undefined
  readonly cached?: boolean
  /** Ist die bisherige Datei nach einem Fehler beim Probeaufruf schon ersetzt? */
  replacementImage?(): string | undefined
  /** Ohne neuere, zugelassene Version ist der Wert null. */
  check(prerelease: boolean): Result<UpdateRelease | null>
  download(version: string): Result<true>
  /** Programme aus dem Installationsordner, ohne Pfade. Unbekannt bleibt von „keine“ unterscheidbar. */
  windowsProcesses(): Promise<readonly string[] | undefined>
  /** Nach dem Beenden der Arbeit. Nur der ausdrücklich bestätigte Neustart darf laufende Programme beenden. */
  install(restart: boolean, cancelled: () => boolean): Result<true>
}
