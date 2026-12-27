/**
 * Port „Gekoppelte Geräte“ (agenten-zugriff/59, E136, E149): die Datei mit dem Bestand der Geräte von Remote Control in den
 * Nutzerdaten, Rechte 0600, nie unter dem Ordner einer Umgebung. Sie hält nur den Hash jedes Gerätetokens. Was davon gilt,
 * entscheidet das Register (`src/main/agent-api/paired-devices.ts`) am Journal der Erteilungen.
 */
import type { DeviceRights } from '../../shared/agent-api/devices'
import type { WriteFailure } from './write-failure'

/** Ein Gerät, wie es gespeichert steht. */
export interface StoredDevice extends DeviceRights {
  readonly id: string
  /** Womit es sich beim Koppeln meldete, etwa „iPhone“. */
  readonly name: string
  /** sha256 des Gerätetokens, hex. */
  readonly hash: string
  /** Wann gekoppelt und bis wann gültig, Millisekunden seit 1970; beides begrenzt das Journal. */
  readonly pairedAt: number
  readonly until: number
}

/**
 * Der Bestand von vor dem Umzug: `none`, es gab keinen; `now`, gerade gesichert und am alten Ort gelöscht; `earlier`, die
 * Sicherung liegt schon im Profil; `failed`, er ließ sich nicht sichern oder löschen und liegt noch am alten Ort.
 */
export type OldDevices = 'none' | 'now' | 'earlier' | { readonly reason: 'failed'; readonly code?: string }

export interface DeviceFile {
  /**
   * Die gespeicherten Geräte; ohne Datei keine. Ungültige Einträge fallen weg. `broken`: gelesen, aber keine Liste dieser
   * Datei, `write` darf sie ersetzen; `unreadable`: nicht zu lesen oder neuerer Fassung, sie bleibt stehen.
   */
  read(): Promise<readonly StoredDevice[] | { reason: 'broken' | 'unreadable' }>
  /**
   * Ersetzt die ganze Liste. Eine kaputte Datei bleibt als Sicherung daneben; eine neuerer Fassung und eine, die sich
   * nicht lesen lässt, ersetzt es nie (A28).
   */
  write(entries: readonly StoredDevice[]): Promise<{ ok: true } | WriteFailure>
  /** Sichert die Datei aus `~/.minimap-remote/` im Profil und löscht sie dort (E187); gelesen wird daraus kein Gerät. */
  moveOld(): Promise<OldDevices>
}
