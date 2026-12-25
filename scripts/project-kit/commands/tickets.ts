/** `tickets`: die Liste aller Tickets, auch der geschlossenen und archivierten. */
import { cardLine, columnTitle, statusWord, withCards } from '../board'
import type { Command } from '../command'

export const ticketsCommand: Command = {
  name: 'tickets',
  usage: '[<bereich>] [--status <wort>] [--blockiert]',
  purpose: 'Liste der Tickets mit Status und Spalte',
  arguments: [0, 1],
  options: { status: { type: 'string' }, blockiert: { type: 'boolean' } },
  run: (call, { files }) =>
    withCards(files, call.args[0], (board, all) => {
      const status = call.text('status')?.toLowerCase()
      const cards = all.filter(
        (card) =>
          (status === undefined || card.status === status) && (!call.has('blockiert') || card.blockers.length > 0)
      )
      return {
        data: { tickets: cards },
        text: [
          `# Tickets (${cards.length})`,
          '',
          ...board.emptyNote,
          ...cards.map((card) => cardLine(card, statusWord(card.status), columnTitle(board, card.column)))
        ].join('\n'),
        problems: board.problems,
        needsMinimap: board.needsMinimap
      }
    })
}
