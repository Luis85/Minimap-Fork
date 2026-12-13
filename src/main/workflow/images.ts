/**
 * Liest Bilder, die ein Ticket verlinkt, für die Ticket-Details
 * (workflow-board/42). Gelesen wird nur eine Datei, deren aufgelöstes Ziel in der
 * Umgebung liegt, die eine erlaubte Endung hat und deren Inhalt dazu passt.
 */
import type { AbsolutePath, EntryPath } from '../../shared/brands'
import { imageTypeOfPath, sniffImageType, ticketAssetPath } from '../../shared/workflow/images'
import { ticketLocation } from '../../shared/workflow/markdown'
import { MAX_TICKET_IMAGE_BYTES, type TicketImageFile, type TicketImageType } from '../../shared/workflow/model'
import { relativePath } from '../../shared/workflow/paths'
import type { EnvironmentFiles } from '../ports/environment-files'

type CheckedImage =
  | Exclude<TicketImageFile, { kind: 'image' }>
  | { kind: 'image'; entry: EntryPath; mimeType: TicketImageType }

/** `src` wie im Markdown, relativ zum Ordner des Tickets `ticketPath`. */
export async function readTicketImage(
  files: EnvironmentFiles,
  environmentPath: AbsolutePath,
  ticketPath: string,
  src: string
): Promise<CheckedImage> {
  const ticket = relativePath(ticketPath)
  if (!ticket || !ticketLocation(ticket)) return { kind: 'refused' }
  const found = ticketAssetPath(ticket, src)
  const expected = found ? imageTypeOfPath(found) : undefined
  // Nur ein Pfad, der schon bereinigt ist.
  const asset = found === undefined ? undefined : relativePath(found)
  if (!asset || !expected || asset !== found) return { kind: 'refused' }
  // Für die Typprüfung reichen die ersten zwölf Bytes (WebP). Das Schema liest das Bild.
  const read = await files.readBytes(environmentPath, asset, 12, { mode: 'start' })
  if ('reason' in read) {
    switch (read.reason) {
      case 'missing':
        return { kind: 'missing' }
      case 'too-large':
        return { kind: 'tooLarge' }
      // Ein Verweis nach außen ist da, aber nicht zu lesen; ein Ordner des Pfads, der hinausführt, findet nichts.
      case 'outside':
        return (await files.kind(environmentPath, asset, { follow: false })) === 'link'
          ? { kind: 'refused' }
          : { kind: 'missing' }
      case 'not-a-file':
      case 'failed':
        return { kind: 'refused' }
    }
  }
  if (read.size > MAX_TICKET_IMAGE_BYTES) return { kind: 'tooLarge' }
  // Der Inhalt entscheidet, nicht die Endung: Ein PNG namens .jpg zeigt sich trotzdem.
  const mimeType = sniffImageType(read.data)
  return mimeType ? { kind: 'image', mimeType, entry: asset } : { kind: 'refused' }
}

/**
 * Der Pfad zum Öffnen eines Bildes aus einem Ticket mit dem Programm des
 * Systems (worktree-management/12): nur, wenn `readTicketImage` es im Ordner
 * `environmentPath` als Bild liest, also drinnen, mit erlaubter Endung und
 * passendem Inhalt; dann sein aufgelöstes Ziel. Sonst `undefined`.
 */
export async function ticketImageToOpen(
  files: EnvironmentFiles,
  environmentPath: AbsolutePath,
  ticketPath: string,
  src: string
): Promise<string | undefined> {
  const image = await readTicketImage(files, environmentPath, ticketPath, src)
  if (image.kind !== 'image') return undefined
  const resolved = await files.resolve(environmentPath, image.entry)
  return resolved.kind === 'entry' ? resolved.target : undefined
}
