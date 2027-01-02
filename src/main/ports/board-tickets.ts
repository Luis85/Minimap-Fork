/**
 * Port „Tickets des Boards“ (workflow-board/67): das Board einer Umgebung lesen, ein Ticket anlegen und eines ändern,
 * ohne Fenster und ohne Verbindung; die Umgebung kommt als Wert. Umgesetzt in `src/main/workflow/board-tickets.ts`.
 * Es ist derselbe Weg, den die Fensterroute, die API v1 der Erweiterungen und die Operationen `board.*` gehen.
 */
import type { AbsolutePath, EntryPath } from '../../shared/brands'
import type { FileProblem } from '../../shared/file-problem'
import type { NewTicket } from '../../shared/workflow/apply-change'
import type {
  BoardTicketChange,
  CreateResult,
  Ticket,
  TicketOrder,
  TicketWriteResult,
  WorkflowConfig,
  WorkflowSnapshot
} from '../../shared/workflow/model'
import type { PathCaller } from './data-folder'

/** Ein gelesener Stand mit der Konfiguration, aus der sich Spalten und Zuordnung ergeben (`columnOf`). */
interface BoardReading {
  config: WorkflowConfig
  snapshot: WorkflowSnapshot
  /** Kannte das Board die Worktrees der Umgebung? Nicht, wenn Git sie nicht nennen konnte; dann ist `snapshot` der Hauptordner allein. */
  worktreesKnown: boolean
  /** `false`: `.minimap/workflow.json` ist da und taugt nicht; vielleicht liegen die Tickets woanders als in `snapshot`. */
  configKnown: boolean
}

export interface BoardTickets {
  /**
   * Der Stand, wie ihn die Karten zeigen, mit oder ohne Fenster. Lesen und Schreiben warten, bis die Worktrees der
   * Umgebung einmal gelesen sind (workflow-board/71).
   */
  read(environment: AbsolutePath): Promise<BoardReading>
  /** Die geltende Konfiguration allein, ohne die Tickets zu lesen. */
  config(environment: AbsolutePath): Promise<WorkflowConfig>
  /** Legt ein Ticket mit der nächsten freien Nummer an und frischt die Fenster der Umgebung auf. */
  create(environment: AbsolutePath, input: NewTicket): Promise<CreateResult>
  /**
   * Ändert ein Ticket, wenn die Datei noch den Stand `hash` hat, und frischt die Fenster der Umgebung auf. Ob `path` auf
   * dem Board steht, prüft es nicht. `allowed` sieht das Ticket, das gerade geändert wird, kurz vor dem Schreiben; mit
   * `false` bleibt die Datei, wie sie ist, und das Ergebnis ist `refused` mit `gone`.
   */
  update(
    environment: AbsolutePath,
    path: EntryPath,
    hash: string,
    change: BoardTicketChange,
    allowed?: (ticket: Ticket) => boolean
  ): Promise<TicketWriteResult>
  /** Die Folge einzelner Tickets (ADR 0074), allein aus dem Hauptordner der Umgebung. Lesen ändert nie etwas. */
  order(environment: AbsolutePath): Promise<TicketOrder>
  /**
   * Ordnet die Tickets neu, wenn die Folge noch den Stand `revision` hat. Erledigte, archivierte und fehlende kommen nicht
   * in die Datei und stehen in `dropped`.
   */
  saveOrder(environment: AbsolutePath, tickets: readonly string[], revision: string): Promise<OrderSave>
}

export type OrderSave =
  | { kind: 'saved'; order: TicketOrder; dropped: string[] }
  /**
   * `changed`: Jemand ordnete inzwischen, auch außerhalb von Minimap. `unreadable`: Die Datei lässt sich nicht lesen oder
   * ist neuer. `refused`: Der Weg zu ihr führt aus der Umgebung hinaus. Geschrieben ist jedes Mal nichts.
   */
  | { kind: 'changed' | 'unreadable' | 'refused' }
  | ({ kind: 'failed' } & FileProblem)

/**
 * Das Board, wie ein Aufrufer der Agenten-API es sieht: Ein Ticket in Minimaps Datenordner gibt es für ihn nicht
 * (agenten-zugriff/65). Umgesetzt in `src/main/workflow/agent-board.ts`.
 */
export type AgentBoard = (caller: PathCaller) => BoardTickets
