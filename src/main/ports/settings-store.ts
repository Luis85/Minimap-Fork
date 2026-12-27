import type { SettingChange, SettingKey, SettingValues, UnreadableSetting } from '../../shared/settings'
import type { SecretFailure, SecretMoveResult } from '../../shared/setting-definitions/secret'
import type { StoredMcpServer } from '../../shared/local-agent/mcp-servers'
import { isOwner, type Caller } from '../../shared/agent-api/caller'
import type { WindowConnection } from './connection'
import type { StoredFailure } from './stored-content'

type Failure = { readonly reason: StoredFailure }
/** Warum eine Änderung nicht steht: die Datei, oder die Einstellungsschicht nahm sie nicht an (`refused`). */
type Saved = { readonly reason: StoredFailure | 'refused' } | undefined

/** Ein bereits geladener Stand genügt für den synchronen Sprach- und Menüstart.
 * Jede Änderung gilt genau einem Schlüssel. Erst nach Bestätigung folgt die nächste. */
export interface SettingsStore {
  /** `kept`: was trotz des Grunds gilt, weil es an einer anderen Stelle liegt (app-rahmen/120). */
  load():
    | { values: SettingValues; invalid: readonly SettingKey[] }
    | (Failure & { readonly kept?: Partial<SettingValues> })
  /** `caller`: wer setzt. Was Rechte trägt, nimmt der Speicher nur vom Besitzer (`refuses`). */
  save(change: SettingChange, caller?: SettingCaller): Saved | Promise<Saved>
  /** Nimmt der Speicher diesen Schlüssel von `caller` nicht an? Dann gilt der Wert auch im Speicher der App nicht. */
  refuses?(key: SettingKey, caller: SettingCaller): boolean
  /** Trägt der Schlüssel Rechte? */
  hasRights?(key: SettingKey): boolean
  /**
   * Der Wert, wie er jetzt gespeichert ist, für Schlüssel mit Rechten; `undefined` für die übrigen und solange sich die
   * Datei gerade nur nicht lesen lässt: Dann gilt, was dieser Lauf schon weiß.
   */
  fresh?(key: SettingKey): { readonly value: unknown } | undefined
  /** Der Schlüssel eines Ordners in einem Wert je Ordner: für jede Schreibweise desselben gleich. Ohne die Methode sein Name. */
  folderId?(folder: string): string
  /** Ein Wert je Ordner, wie er gilt: mit dem, was Worktrees erben (app-rahmen/133). Andere bleiben, wie sie sind. */
  applied?<K extends SettingKey>(key: K, own: SettingValues[K]): SettingValues[K]
  /** Die Schlüssel mit Rechten, deren gespeicherter Wert sich selbst nicht lesen lässt, ganz oder in einem Ordner. */
  unread?(): readonly SettingKey[]
  /** Welche Werte mit Rechten unlesbar sind, auch in Worktrees, wo darum nichts gilt, und was aus Geheimnissen im Klartext wurde. */
  standing?(): SettingsStanding
  /** Hört Änderungen, die nicht über `save` kamen. Ohne die Methode gibt es keine. */
  follow?(listener: (change: SettingChange) => void, standingChanged?: () => void): void
}

/**
 * Wer setzt: der Aufrufer am Tor der Agenten-API, das Fenster selbst (seine Verbindung, nie eine Angabe darin) oder der
 * Kern für sich. `gate` ist das Tor, das einen Zugriff speichert, den der Mensch dort erteilt hat (`agentApiAccess`).
 */
export type SettingCaller = Pick<Caller, 'kind'> | WindowConnection | { readonly kind: 'core' | 'gate' }

/** Ist es der Besitzer? Ein Fenster der App ist der Nutzer (E86); das Tor steht nur für seinen eigenen Schlüssel ein. */
export const maySetRights = (caller: SettingCaller, isGateKey: boolean): boolean =>
  isOwner(caller) || caller.kind === 'window' || (caller.kind === 'gate' && isGateKey)

/**
 * Was das Fenster neben den Werten wissen muss. `unreadable` nennt auch Worktrees, in denen nichts gilt, weil ihr
 * Hauptordner nicht feststeht oder unlesbar ist. `secrets`: der Umzug der Variablen der MCP-Server von Ollama. */
export interface SettingsStanding {
  /** E359: Für den Hinweis am Lauf nur den Schalter, nie Muster oder ihre Anzahl. */
  readonly redactionActive?: true
  readonly unreadable: UnreadableSetting[]
  readonly secrets: SecretMoveResult
}

/** Warum die MCP-Server nicht gespeichert sind. `duplicate`: An dem Ort steht schon ein anderer Server dieses Namens. */
export type ServersRefusal =
  | { readonly reason: Exclude<SecretFailure, 'failed'> | 'invalid' | 'duplicate' | 'not-allowed' }
  /** `written`: Der gesetzte Server steht trotzdem schon an seinem Ort, so gespeichert; nur der Rest scheiterte. */
  | { readonly reason: 'failed'; readonly written?: StoredMcpServer }

type Content = Readonly<Record<string, unknown>>

/** Die alte Datei, wie sie dasteht: die Quelle des Umzugs in die Einstellungsschicht (app-rahmen/120, A28). */
export interface SettingsSource {
  /**
   * Ungeprüft und mit unbekannten Schlüsseln; `undefined` ohne Datei. `replaced`: Sie trat an die Stelle einer kaputten,
   * und was darin fehlt, hatte der Nutzer vielleicht gewählt.
   */
  stored(): { readonly values: Content | undefined; readonly replaced?: true } | Failure
  /**
   * Legt vor dem Schritt `version` eine Kopie daneben, mit dem, was `part` aus der Datei nimmt: Der Rest kann Geheimnisse
   * im Klartext enthalten. Eine vorhandene Kopie bleibt; sie zeigt den ältesten Stand.
   */
  backUp(version: number, part: (content: Content) => Content): Failure | undefined
  /** Setzt einen Schlüssel in der alten Datei, ungeprüft; nur für Werte, deren Umzug nicht gelang. */
  put(key: string, value: unknown): Failure | undefined
  /** Die alte Datei und jede Kopie aus `versions`, die es gibt. Lässt sich eine nicht lesen, weiß niemand, was darin steht. */
  contents(versions: readonly number[]): readonly Content[] | Failure
  /** Ändert die alte Datei und jede Kopie aus `versions` (`isCopy`); `undefined` lässt eine, wie sie ist. */
  rewrite(
    versions: readonly number[],
    change: (content: Content, isCopy: boolean) => Content | undefined
  ): Failure | undefined
}
