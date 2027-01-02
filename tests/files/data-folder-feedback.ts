/** Die Angaben für die Feedback-Operationen in der Datenordner-Probe (release/08). */
import type { OperationRow } from './data-folder-operations'

export const FEEDBACK_ROWS = {
  'feedback.list': { files: 'human' },
  'feedback.read': { files: 'human' },
  'feedback.save': { files: 'human' },
  'feedback.remove': { files: 'human' },
  'feedback.prepare-restart': { files: 'human' },
  'feedback.restart': { files: 'human' },
  'feedback.preview': { files: 'human' },
  'feedback.publish': { files: 'human' },
  'feedback.reconcile': { files: 'human' }
} satisfies Readonly<Record<string, OperationRow>>
