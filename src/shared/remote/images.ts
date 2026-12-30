/**
 * Was an einer Nachricht vom Handy hängt: Bilder (remote-control/51) verkleinert die Seite und schickt sie als
 * `data:`-Adresse, Textdateien (52) mit ihrem Inhalt. Der Rechner reicht beide wie angehängte Dateien weiter. Im
 * Verlauf stehen nur die Anzahl der Bilder und die Namen der Dateien; ein Bild holt das Handy einzeln (227).
 */
import * as v from 'valibot'
import type { MinimapItem } from '../sessions/minimap-item'
import type { MinimapView } from '../sessions/minimap-view'
import { attachmentName, imageFile, officeFile } from '../sessions/native-context'
import type { RemoteMentionRef } from './mentions'

/** So viele Bilder und Dateien trägt eine Nachricht zusammen; der Rechner nimmt acht Anhänge an, der Grundkontext braucht davon selbst welche. */
export const MAX_IMAGES = 5
/** So lang ist ein Bild höchstens, als `data:`-Adresse (etwa 1,5 MB). */
export const IMAGE_CHARS = 1_200_000
/** So lang ist eine Textdatei höchstens, in Zeichen; mehr passt kaum neben ein Gespräch in den Kontext. */
export const FILE_CHARS = 200_000
/** So groß ist eine Nachricht mit Anhängen höchstens; eine Datei zählt maskiert höchstens so viel wie ein Bild. */
export const ATTACHED_BODY_BYTES = MAX_IMAGES * IMAGE_CHARS + 65_536

const DATA_URL = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/

const picture = v.pipe(v.string(), v.maxLength(IMAGE_CHARS), v.regex(DATA_URL))
/** Ein gesendetes Bild, wie das Handy es bekommt (remote-control/227). */
export const remoteImage = v.object({ url: picture })
export type RemoteImage = v.InferOutput<typeof remoteImage>

export const remoteImages = v.optional(v.pipe(v.array(picture), v.minLength(1), v.maxLength(MAX_IMAGES)))
type RemoteImages = v.InferOutput<typeof remoteImages>

/** Nur Text: Bilder gehen verkleinert, und was erst umgewandelt werden müsste, nimmt der Agent hier nicht. */
export const remoteFileName = v.pipe(
  attachmentName,
  v.check((name) => !imageFile.test(name) && !officeFile.test(name))
)
const remoteFile = v.strictObject({
  name: remoteFileName,
  text: v.pipe(
    v.string(),
    v.maxLength(FILE_CHARS),
    v.check((text) => !text.includes('\0'))
  )
})
export type RemoteFile = v.InferOutput<typeof remoteFile>
export const remoteFiles = v.optional(
  v.pipe(
    v.array(remoteFile),
    v.minLength(1),
    v.maxLength(MAX_IMAGES),
    v.check((files) => new Set(files.map(({ name }) => name)).size === files.length)
  )
)

/** Was an einer Nachricht hängt. */
export interface RemoteAttached {
  images?: RemoteImages
  files?: RemoteFile[] | undefined
  /** Einträge aus Minimap (remote-control/246); was dahintersteht, liest der Rechner beim Senden. */
  mentions?: RemoteMentionRef[] | undefined
}

/** Ob es zusammen nicht zu viele sind; die Schemas zählen Bilder und Dateien einzeln. */
export const attachesFew = ({ images = [], files = [] }: RemoteAttached): boolean =>
  images.length + files.length <= MAX_IMAGES

/**
 * Die Anhänge eines Auftrags, Bilder benannt nach ihrer Stelle; den Inhalt prüft der Chat wie jede Datei. `items`: die
 * gefundenen Einträge aus Minimap und die Ansicht.
 */
export function attachmentsOf(
  { images = [], files = [] }: RemoteAttached,
  items: readonly (MinimapItem | MinimapView)[] = []
) {
  const pictures = images.map((text, index) => ({ name: `bild-${index + 1}.${DATA_URL.exec(text)?.[1]}`, text }))
  const attachments = [...pictures, ...files]
  const references = [...attachments.map(({ name }) => ({ kind: 'attachment' as const, name })), ...items]
  return attachments.length ? { attachments, references } : { references }
}
