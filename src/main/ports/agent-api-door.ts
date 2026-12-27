/**
 * Port „Lokale Tür der Agenten-API“ (agenten-zugriff/16, Nachtrag zu ADR 0024): eine Verbindung nur für den eigenen
 * Nutzer, über die die CLI `minimap` mit der laufenden App spricht, Zeile für Zeile JSON. Beide Seiten stehen hier:
 * `AgentDoorHost` lauscht in der App, `AgentDoorClient` fragt aus der CLI. Was eine Zeile bedeutet, entscheidet die
 * Tür in `src/main/agent-api/door.ts`; der Adapter (`src/main/adapters/agent-api-door/`) trägt nur Zeilen.
 *
 * Zusagen (Konformitätssuite `tests/agent-door/conformance.ts`):
 * - Was auf einer Verbindung nacheinander oder nebeneinander läuft, sagt `doorConnection`
 *   (`src/shared/agent-api/door-connection.ts`): ohne `id` in der Reihenfolge der Anfragen, mit `id` nebeneinander.
 * - Ein Strom (agenten-zugriff/38) kommt Zeile für Zeile in Folge. Wer langsam liest, bremst ihn: Die App zieht die
 *   nächste Zeile erst, wenn die Verbindung wieder Platz hat. Die Frist des Clients gilt nur bis zur ersten Zeile.
 * - Schließt der Client die Verbindung (Abbruch, Frist), bricht das `signal` des offenen Aufrufs ab (agenten-zugriff/30).
 * - Eine Zeile, die kein JSON ist, kommt als `undefined` bei `answer` an; eine zu lange beendet die Verbindung.
 * - Lauscht keine App (nie geöffnet, beendet, abgestürzt), antwortet der Client sofort `app-not-running`. Er startet
 *   nie die App.
 */
import type { AgentDoorClosedReason } from '../../shared/agent-api/door-state'
import type { Refused } from '../../shared/file-problem'
import type { Disposable } from './disposable'

/**
 * Was die Tür mit einer gelesenen Zeile tut: ihre Antwort als Objekt, das als Zeile zurückgeht, oder bei einem Strom
 * mehrere nacheinander. `signal` bricht ab, wenn niemand mehr darauf wartet.
 */
export type AgentDoorAnswer = (frame: unknown, signal: AbortSignal) => Promise<object | AsyncIterable<object>>

/** Die Tür, solange sie lauscht. `address`: wie die CLI sie erreicht (Pipe oder Socket). */
export interface AgentDoorListener extends Disposable {
  readonly address: string
}

export interface AgentDoorHost {
  /**
   * Die neue, zufällige Adresse dieses Hosts, schon bevor er lauscht: Sessions, die vor dem Öffnen starten, bekommen
   * sie so auch (`MINIMAP_AGENT_DOOR`); bis die Tür lauscht, antwortet der Client dort `app-not-running`.
   */
  readonly address: string
  /**
   * Lauscht unter `address` (einmal je Host) und schreibt sie in die Datei der Tür (Ordner 0700, Datei 0600 in den
   * Nutzerdaten); `dispose` schließt die Tür und löscht die Datei. Scheitert ein Schritt, bleibt die Tür zu, mit dem
   * Grund (`AgentDoorClosedReason`), den Einstellungen › MCP-Server als Wort zeigen.
   */
  open(answer: AgentDoorAnswer): Promise<AgentDoorListener | Refused<AgentDoorClosedReason>>
}

/** Warum der Client keine Antwort hat: keine App da, oder die App antwortete nicht in der Frist. */
type AgentDoorClientReason = 'app-not-running' | 'no-answer'

interface AgentDoorAsk {
  /** Bricht die Frage ab: Die Verbindung schließt, die Antwort ist `no-answer`. */
  signal?: AbortSignal | undefined
  /** Die längste Wartezeit der Operation (`AgentOperation.longestWaitMs`); der Client wartet länger. */
  longestWaitMs?: number | undefined
}

export interface AgentDoorClient {
  /** Schickt eine Zeile und liest die eine Antwort; was sie bedeutet, prüft der Aufrufer. */
  ask(frame: object, options?: AgentDoorAsk): Promise<{ reply: unknown } | Refused<AgentDoorClientReason>>
}

/** Ein Element eines abonnierten Stroms: eine rohe Zeile, oder zuletzt der Grund, warum keine mehr kommt. */
export type AgentDoorStreamed = { reply: unknown } | Refused<AgentDoorClientReason>

export interface AgentDoorStreams {
  /**
   * Abonniert einen Strom über eine eigene Verbindung (agenten-zugriff/38). Die Zeilen enden mit der letzten des Stroms
   * (`doorStreamGoesOn`) oder mit dem Grund, wenn die Verbindung vorher wegfällt. `signal` bestellt ab: Die Verbindung
   * schließt, die App meldet den Abonnenten ab, und es kommt nichts mehr.
   */
  subscribe(frame: object, options?: Pick<AgentDoorAsk, 'signal'>): AsyncIterable<AgentDoorStreamed>
}
