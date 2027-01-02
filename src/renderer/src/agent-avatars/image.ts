/** Schneidet lokale Profilbilder zu und zeichnet die geprüften JPEG-Daten aus dem Projekt auf Desktop und Handy. */
import { avatarEdge } from '../../../shared/agent-profiles/avatar-jpeg'
import { avatarBytes } from '../../../shared/agent-profiles/avatar'

export const types = ['image/jpeg', 'image/png', 'image/webp']
export const maxBytes = 10 * 1024 * 1024

/** Die Mitte quadratisch ausschneiden. Durch Neuzeichnen bleiben EXIF-Daten auf dem Gerät. */
export async function makeAvatar(file: File): Promise<string | undefined> {
  if (!types.includes(file.type) || !file.size || file.size > maxBytes) return
  const bitmap = await createImageBitmap(file)
  try {
    const canvas = document.createElement('canvas')
    const edge = Math.min(bitmap.width, bitmap.height)
    for (const size of [avatarEdge, 112, 80]) {
      canvas.width = canvas.height = size
      const context = canvas.getContext('2d')
      if (!context) return
      // JPEG hat keinen Alphakanal. Transparente Bereiche bleiben auch im Dunkelmodus weiß.
      context.fillStyle = 'white'
      context.fillRect(0, 0, size, size)
      context.drawImage(bitmap, (bitmap.width - edge) / 2, (bitmap.height - edge) / 2, edge, edge, 0, 0, size, size)
      const image = canvas.toDataURL('image/jpeg', 0.8)
      if (avatarBytes(image)) return image
    }
    return undefined
  } finally {
    bitmap.close()
  }
}

/** Desktop erlaubt blob:, das Handy data:. Auf beiden liest der Bilddecoder dieselben Bytes. */
export async function paintAvatar(canvas: HTMLCanvasElement, value: string) {
  const bytes = avatarBytes(value)
  if (!bytes) return false
  const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/jpeg' }))
  try {
    const context = canvas.getContext('2d')
    if (!context) return false
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    return true
  } finally {
    bitmap.close()
  }
}

export function avatarInitials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/u)
      .slice(0, 2)
      .map((word) => Array.from(word)[0])
      .join('')
      .toUpperCase() || '?'
  )
}
