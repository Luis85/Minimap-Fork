/** `board`: die Spalten mit ihren Karten; archivierte Tickets stehen auf keiner. */
import { cardLine, notFound, statusWord, withCards } from '../board'
import type { Command } from '../command'

export const boardCommand: Command = {
  name: 'board',
  usage: '[<bereich>] [--spalte <id>]',
  purpose: 'Spalten mit ihren Tickets',
  arguments: [0, 1],
  options: { spalte: { type: 'string' } },
  run(call, { files }) {
    const [area] = call.args
    return withCards(files, area, (board, cards) => {
      const wanted = call.text('spalte')
      const shown = board.config.columns.filter(({ id }) => wanted === undefined || id === wanted)
      if (!shown.length) {
        const known = board.config.columns.map(({ id }) => id).join(', ')
        return notFound(board, `die Spalte „${wanted}“`, undefined, ` Spalten: ${known}.`)
      }
      const columns = shown.map(({ id, title }) => ({
        id,
        title,
        tickets: cards.filter(({ column }) => column === id)
      }))
      return {
        data: { source: board.source, area: area ?? null, columns },
        text: [
          `# Board: ${area ?? files.name}`,
          ...(board.emptyNote.length ? ['', ...board.emptyNote] : []),
          ...columns.flatMap((column) => [
            '',
            `## ${column.title} (${column.tickets.length})`,
            '',
            ...(column.tickets.length
              ? column.tickets.map((card) => cardLine(card, statusWord(card.status)))
              : ['leer'])
          ])
        ].join('\n'),
        problems: board.problems,
        needsMinimap: board.needsMinimap
      }
    })
  }
}
