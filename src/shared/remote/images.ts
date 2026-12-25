/**
 * Bilder in einer Nachricht vom Handy (remote-control/51): Die Seite verkleinert sie und schickt sie als `data:`-Adresse
 * mit, der Rechner reicht sie wie angehängte Dateien weiter. Im Verlauf bleibt nur ihre Anzahl.
 */
import * as v from 'valibot'

/** So viele Bilder trägt eine Nachricht; der Rechner nimmt acht Anhänge an, der Grundkontext braucht davon selbst welche. */
export const MAX_IMAGES = 5
/** So lang ist ein Bild höchstens, als `data:`-Adresse (etwa 1,5 MB). */
export const IMAGE_CHARS = 2_000_000
/** So groß ist eine Nachricht mit Bildern höchstens; der Text zählt bis zu vier Bytes je Zeichen und wird maskiert. */
export const IMAGE_BODY_BYTES = MAX_IMAGES * IMAGE_CHARS + 65_536

const DATA_URL = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/

export const remoteImages = v.optional(
  v.pipe(
    v.array(v.pipe(v.string(), v.maxLength(IMAGE_CHARS), v.regex(DATA_URL))),
    v.minLength(1),
    v.maxLength(MAX_IMAGES)
  )
)
export type RemoteImages = v.InferOutput<typeof remoteImages>

/** Die Bilder als Anhänge eines Auftrags, benannt nach ihrer Stelle; den Inhalt prüft der Chat wie jede Datei. */
export function imageAttachments(images: RemoteImages) {
  if (!images) return { references: [] }
  const attachments = images.map((text, index) => ({ name: `bild-${index + 1}.${DATA_URL.exec(text)?.[1]}`, text }))
  return { attachments, references: attachments.map(({ name }) => ({ kind: 'attachment' as const, name })) }
}
