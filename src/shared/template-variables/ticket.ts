/** Die Variablen einer Sitzung im Ticket. Werte samt Formatierung, wie sie heute in die Vorlage gehen. */
import { sessionPhase } from '../workflow/board'
import { taskFor } from '../workflow/session-tasks'
import { labelsOf } from './labels'
import type { TemplateVariable } from './types'

export const ticketVariables: readonly TemplateVariable[] = [
  {
    id: 'file',
    names: { de: 'datei', en: 'file' },
    description: 'file',
    context: 'ticket',
    uses: [{ use: 'ticket-session', required: true }, { use: 'free-session' }],
    // Im Ticket sein Pfad, in der freien Session die Erwähnung `@pfad`, wie sie das Ziehen aufs Terminal ergibt.
    resolve: ({ ticket, file }) => ticket?.path ?? file
  },
  {
    id: 'ticket',
    names: { de: 'ticket', en: 'ticket' },
    description: 'ticket',
    context: 'ticket',
    uses: [{ use: 'ticket-session' }, { use: 'feature-session' }],
    // Im neuen Feature das Ticket „Erstes Konzept“, sonst dessen Spezifikation.
    resolve: ({ ticket, newFeature }) =>
      ticket?.path ?? (newFeature && (newFeature.ticket ?? `${newFeature.path}/spec.md`))
  },
  {
    id: 'references',
    names: { de: 'referenzen', en: 'references' },
    description: 'references',
    context: 'ticket',
    uses: [{ use: 'ticket-session' }],
    resolve: ({ ticket, language }) =>
      ticket &&
      (ticket.references.length
        ? `${labelsOf(language).references}\n${ticket.references.map((path) => `- ${path}`).join('\n')}\n\n`
        : '')
  },
  {
    id: 'task',
    names: { de: 'auftrag', en: 'task' },
    description: 'task',
    context: 'ticket',
    uses: [{ use: 'ticket-session', required: true }],
    // Erst die Phase aus Status und Spalte, dann der Typ (`sessionPhase`).
    resolve: ({ ticket, config, language }) =>
      ticket && config && taskFor(ticket, sessionPhase(ticket, config), config, language ?? 'de')
  }
]
