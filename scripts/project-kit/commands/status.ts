/** `stand`: das Projekt auf einen Blick. */
import { KIT_VERSION } from '../../../src/shared/project-kit/head'
import { countTickets } from '../../../src/shared/workflow/board'
import { cardsOf, readBoard } from '../board'
import type { Command } from '../command'

export const statusCommand: Command = {
  name: 'stand',
  usage: '',
  purpose: 'Bereiche und Tickets je Spalte',
  arguments: [0, 0],
  options: {},
  run(_call, { files }) {
    const board = readBoard(files)
    const cards = cardsOf(board.tickets, board)
    const columns = board.config.columns.map(({ id, title }) => ({
      id,
      title,
      tickets: cards.filter(({ column }) => column === id).length
    }))
    const counts = countTickets(board.tickets, board.tickets, [])
    const sunset = board.areas.filter((area) => area.sunset).length
    return {
      data: { project: files.name, areas: { total: board.areas.length, sunset }, tickets: counts, columns },
      text: [
        `# Stand: ${files.name}`,
        '',
        `- Bereiche: ${board.areas.length}${sunset ? `, davon ${sunset} eingestellt` : ''}`,
        `- Tickets: ${counts.open} offen (${counts.blocked} blockiert), ${counts.closed} geschlossen, ${counts.archived} archiviert`,
        `- Projekt-Kit: Fassung ${KIT_VERSION}`,
        '',
        '## Tickets je Spalte',
        '',
        ...columns.map(({ title, tickets }) => `- ${title}: ${tickets}`)
      ].join('\n'),
      problems: board.problems,
      needsMinimap: board.needsMinimap
    }
  }
}
