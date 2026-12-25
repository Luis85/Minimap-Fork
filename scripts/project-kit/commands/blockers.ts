/** `blocker`: worauf offene Tickets warten. */
import { cardLine, cardsOf, readBoard, statusWord, ticketsIn } from '../board'
import type { Command } from '../command'

export const blockersCommand: Command = {
  name: 'blocker',
  usage: '[<bereich>]',
  purpose: 'Offene und fehlende Abhängigkeiten je Ticket',
  arguments: [0, 1],
  options: {},
  run(call, { files }) {
    const board = readBoard(files)
    const tickets = ticketsIn(board, call.args[0])
    if (!Array.isArray(tickets)) return tickets
    const blocked = cardsOf(tickets, board).filter(({ blockers }) => blockers.length > 0)
    return {
      data: { tickets: blocked },
      text: [
        `# Blockierte Tickets (${blocked.length})`,
        '',
        ...blocked.map((card) => cardLine(card, statusWord(card.status)))
      ].join('\n'),
      problems: board.problems,
      needsMinimap: board.needsMinimap
    }
  }
}
