/** Prüft die Bildmaße eines Profilbilds vor dem Entpacken. Die Dateigröße allein begrenzt den Speicherbedarf nicht. */
export const avatarEdge = 160
const frames = new Set([0xc0, 0xc1, 0xc2])

function smallFrame(view: DataView, start: number, length: number) {
  // SOF enthält Bittiefe, Höhe, Breite, Anzahl der Komponenten und je Komponente drei Bytes.
  if (length < 11 || length !== 8 + 3 * view.getUint8(start + 7)) return false
  const height = view.getUint16(start + 3)
  const width = view.getUint16(start + 5)
  return height > 0 && height <= avatarEdge && width > 0 && width <= avatarEdge
}

function tableOrMetadata(marker: number) {
  return marker === 0xc4 || marker === 0xdb || marker === 0xdd || marker === 0xfe || (marker >= 0xe0 && marker <= 0xef)
}

function segmentAt(view: DataView, offset: number) {
  if (offset + 4 > view.byteLength || view.getUint8(offset) !== 0xff) return
  const start = offset + 2
  const length = view.getUint16(start)
  if (length < 2 || start + length > view.byteLength - 2) return
  return { marker: view.getUint8(offset + 1), start, length }
}

/** Ab dem Startmarker die Segmente an ihren Längen durchlaufen. Maße nur aus einem einzigen Frame vor den Bilddaten. */
export function compactJpeg(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  if (view.byteLength < 4 || view.getUint16(0) !== 0xffd8 || view.getUint16(view.byteLength - 2) !== 0xffd9)
    return false
  let frame = false
  let offset = 2
  while (offset < view.byteLength - 2) {
    const segment = segmentAt(view, offset)
    if (!segment) return false
    const { marker, start, length } = segment
    offset = start + length
    if (marker === 0xda) return frame && length >= 8 && offset < view.byteLength - 2
    if (frames.has(marker)) {
      if (frame || !smallFrame(view, start, length)) return false
      frame = true
    } else if (!tableOrMetadata(marker)) return false
  }
  return false
}
