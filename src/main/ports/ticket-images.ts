/**
 * Port „Bilder der Tickets“ (workflow-board/74): das Bild, das ein Ticket einer Umgebung verlinkt, als Bytes mit
 * Medientyp, ohne Seite und ohne Fenster. Umgesetzt in `src/main/workflow/ticket-images.ts`; den Dienst gibt es über
 * `EnvironmentServices` unter `images`. Eine Adresse für eine Seite baut erst die Route des Fensters.
 */
import type { AbsolutePath } from '../../shared/brands'
import type { TicketImageFile, TicketImageType } from '../../shared/workflow/model'

/** Warum es kein Bild gibt: `missing`, `refused` oder `tooLarge`, wie `TicketImageFile` sie beschreibt. */
export type NoTicketImage = Exclude<TicketImageFile, { kind: 'image' }>

/** Ein Bild und der Ordner, dessen Fassung des Tickets gilt: die Umgebung oder einer ihrer Worktrees. */
export interface FoundTicketImage {
  kind: 'image'
  folder: AbsolutePath
  mimeType: TicketImageType
}

/** `ticket`: der Pfad des Tickets, relativ zur Umgebung; `src`: das Ziel des Bildes, wie es im Markdown steht. */
export interface TicketImages {
  /** Gibt es das Bild? Liest nur seinen Anfang, für Aufrufer, die die Bytes erst später brauchen. */
  find(ticket: string, src: string): Promise<FoundTicketImage | NoTicketImage>
  /** Das ganze Bild, höchstens `MAX_TICKET_IMAGE_BYTES` Bytes. */
  read(ticket: string, src: string): Promise<(FoundTicketImage & { data: Uint8Array }) | NoTicketImage>
}
