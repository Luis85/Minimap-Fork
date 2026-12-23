/** Worte zu den Dateien der Whiteboards (app-whiteboards/05). */
import { FILE_REASONS, fileReasonText, type FileReason } from '../../../shared/file-problem'
import type { Messages } from '../../../shared/i18n'
import type { WhiteboardReason } from '../../../shared/whiteboard/saved'

const isFileReason = (reason: WhiteboardReason): reason is FileReason =>
  (FILE_REASONS as readonly string[]).includes(reason)

/** Der Satz zu einem Grund. */
export function whiteboardReasonText(reason: WhiteboardReason, m: Messages): string {
  if (reason === 'exists') return m.whiteboard.reasons.exists
  return isFileReason(reason) ? fileReasonText(reason, m.failures.file) : m.whiteboard.reasons[reason]
}

const two = (value: number): string => String(value).padStart(2, '0')

/** Der Vorschlag beim ersten Speichern: „Whiteboard 2026-08-01 14.05“. */
export function suggestedName(now: Date): string {
  const day = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`
  return `Whiteboard ${day} ${two(now.getHours())}.${two(now.getMinutes())}`
}
