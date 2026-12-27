/** Warum nichts aus der Zwischenablage kam. */
type Reason = 'none' | 'denied'

/** Text in die Zwischenablage des Handys; `false`, wenn der Browser es nicht zulässt. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

export const isImage = ({ type }: { type: string }): boolean => type.startsWith('image/')

/** Ob dieser Browser die Zwischenablage auf Knopfdruck hergibt. */
export const pastesOnTap = (): boolean => typeof navigator.clipboard?.read === 'function'

/** Ob der Zugriff dauerhaft gesperrt ist. Safari kennt die Frage nicht und fragt jedes Mal selbst. */
async function isBlocked(): Promise<boolean> {
  try {
    return (await navigator.permissions.query({ name: 'clipboard-read' as PermissionName })).state === 'denied'
  } catch {
    return false
  }
}

/**
 * Was in der Zwischenablage liegt: Bilder oder, ohne eines, Text. Auf dem iPhone fragt iOS dafür mit „Einfügen“ nach; ein
 * Nein dort ist kein Fehler (`reason` fehlt dann).
 */
export async function readClipboard(): Promise<{ images: Blob[]; text: string } | { reason: Reason | undefined }> {
  try {
    const items = await navigator.clipboard.read()
    const read = async (item: ClipboardItem, fits: (type: string) => boolean): Promise<Blob | undefined> => {
      const type = item.types.find(fits)
      return type === undefined ? undefined : item.getType(type)
    }
    const images = await Promise.all(items.map((item) => read(item, (type) => isImage({ type }))))
    const found = images.filter((blob) => blob !== undefined)
    if (found.length) return { images: found, text: '' }
    const texts = await Promise.all(
      items.map(async (item) => (await read(item, (type) => type === 'text/plain'))?.text())
    )
    const text = texts.filter(Boolean).join('\n')
    return text ? { images: [], text } : { reason: 'none' }
  } catch {
    return { reason: (await isBlocked()) ? 'denied' : undefined }
  }
}
