/**
 * Liest und schreibt die Folge einzelner Tickets (`.minimap/ticket-order.json`, workflow-board/101, ADR 0074). Es gilt
 * allein die Fassung im Hauptordner der Umgebung. Geschrieben wird atomar, in der Warteschlange des Boards und nur über den
 * Stand, den der Aufrufer las; eine unlesbare oder neuere Datei bleibt, wie sie ist. Was die Datei bedeutet, steht in
 * `src/shared/workflow/ticket-order.ts`.
 */
import { childEntry, ROOT_ENTRY, type AbsolutePath } from '../../shared/brands'
import type { TicketOrder } from '../../shared/workflow/model'
import {
  NO_TICKET_ORDER,
  orderedForBoard,
  parseTicketOrder,
  TICKET_ORDER_PATH,
  ticketOrderText,
  withOthersKept
} from '../../shared/workflow/ticket-order'
import type { BoardTickets, OrderSave } from '../ports/board-tickets'
import type { EnvironmentFiles, UpdateResult } from '../ports/environment-files'
import { readIfThere, writeOutcome } from './entries'

/** Die geltende Folge; ohne Datei `NO_TICKET_ORDER`, mit `problem`, wenn sie nicht taugt. */
export async function readTicketOrder(files: EnvironmentFiles, environment: AbsolutePath): Promise<TicketOrder> {
  const read = await readIfThere(files, environment, TICKET_ORDER_PATH)
  if (read.kind === 'none') return NO_TICKET_ORDER
  if (read.kind === 'unreadable') return { tickets: [], revision: '', problem: 'invalid' }
  return { tickets: [], ...parseTicketOrder(read.text), revision: read.version }
}

interface SaveOrderParts {
  files: EnvironmentFiles
  read: BoardTickets['read']
  /** Das Board ohne das, was dem Aufrufer verborgen ist, wie es der Besitzer sieht; fehlt, wenn er selbst alles sieht. */
  readWhole?: BoardTickets['read'] | undefined
}

/** Schreibt genau über den Stand `before`; der Ordner `.minimap` entsteht mit der ersten Folge. */
async function write(
  files: EnvironmentFiles,
  environment: AbsolutePath,
  tickets: readonly string[],
  before: TicketOrder
): Promise<UpdateResult> {
  const isNew = before === NO_TICKET_ORDER
  if (isNew) {
    const folder = await files.makeFolder(environment, childEntry(ROOT_ENTRY, '.minimap'), { parents: true })
    if (typeof folder === 'object') return folder
  }
  return files.update(environment, TICKET_ORDER_PATH, (previous) => ticketOrderText(tickets, previous), {
    expect: isNew ? 'absent' : { version: before.revision }
  })
}

function ordered(
  wanted: readonly string[],
  { snapshot, worktreesKnown, configKnown }: Awaited<ReturnType<BoardTickets['read']>>
) {
  // Ohne die Konfiguration steht der Ordner der Tickets nicht fest: Dann sagt keines der gelesenen, was erledigt ist.
  const board = configKnown ? snapshot : { ...snapshot, tickets: [] }
  return orderedForBoard(wanted, board, worktreesKnown && configKnown)
}

/** Siehe `BoardTickets.saveOrder`; der Aufrufer lässt je Umgebung nur eines zugleich laufen. */
export async function saveTicketOrder(
  { files, read, readWhole }: SaveOrderParts,
  environment: AbsolutePath,
  wanted: readonly string[],
  revision: string
): Promise<OrderSave> {
  const before = await readTicketOrder(files, environment)
  if (before.problem) return { kind: 'unreadable' }
  if (before.revision !== revision) return { kind: 'changed' }
  const own = ordered(wanted, await read(environment))
  const { kept, dropped } =
    readWhole && own.dropped.length
      ? withOthersKept(wanted, before.tickets, own, ordered(wanted, await readWhole(environment)))
      : own
  // Ändert jemand außerhalb von Minimap die Datei bis hierher, merkt es `expect`.
  const result = writeOutcome(await write(files, environment, kept, before), TICKET_ORDER_PATH)
  if (result.kind === 'saved') return { kind: 'saved', order: { tickets: kept, revision: result.version }, dropped }
  if (result.kind === 'failed') return result
  return { kind: result.kind === 'refused' ? 'refused' : 'changed' }
}
