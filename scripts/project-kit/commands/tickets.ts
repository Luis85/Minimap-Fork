/** `tickets`: die Liste aller Tickets, auch der geschlossenen und archivierten. */
import { cardLine, cardsOf, columnTitle, readBoard, statusWord, ticketsIn } from '../board'
import type { Command } from '../command'

export const ticketsCommand: Command = {
  name: 'tickets',
  usage: '[<bereich>] [--status <wort>] [--blockiert]',
  purpose: 'Liste der Tickets mit Status und Spalte',
  arguments: [0, 1],
  options: { status: { type: 'string' }, blockiert: { type: 'boolean' } },
  run(call, { files }) {
    const board = readBoard(files)
    const tickets = ticketsIn(board, call.args[0])
    if (!Array.isArray(tickets)) return tickets
    const status = call.text('status')?.toLowerCase()
    const cards = cardsOf(tickets, board).filter(
      (card) => (status === undefined || card.status === status) && (!call.has('blockiert') || card.blockers.length > 0)
    )
    return {
      data: { tickets: cards },
      text: [
        `# Tickets (${cards.length})`,
        '',
        ...cards.map((card) => cardLine(card, statusWord(card.status), columnTitle(board, card.column)))
      ].join('\n'),
      problems: board.problems,
      needsMinimap: board.needsMinimap
    }
  }
}
