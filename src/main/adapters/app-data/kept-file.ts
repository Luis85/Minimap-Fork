/**
 * Was die Dateien des Profils gemeinsam haben, die Rechte tragen (Geräte, bekanntes Zertifikat): Lesen mit einem Grund und
 * Platz machen vor dem Ersetzen, ohne den Inhalt einer kaputten oder neueren Datei zu verlieren (A28).
 */
import { readFile, rename } from 'node:fs/promises'

/** `broken`: gelesen, aber nicht diese Datei; `newer`: von einer neueren Fassung; `io`: nicht zu lesen. */
type UnusableReason = 'missing' | 'io' | 'broken' | 'newer'

export const succeeded = (work: Promise<unknown>): Promise<boolean> =>
  work.then(
    () => true,
    () => false
  )

/** Der Text einer Datei; `undefined`, wenn es sie nicht gibt. */
export async function textOf(file: string): Promise<string | undefined | { reason: 'io' }> {
  try {
    return await readFile(file, 'utf8')
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'ENOENT' ? undefined : { reason: 'io' }
  }
}

/** Der Inhalt einer Datei, wie `parse` ihn versteht. */
export async function contentOf<Content extends object>(
  file: string,
  parse: (text: string) => Content | { reason: 'broken' | 'newer' }
): Promise<Content | { reason: UnusableReason }> {
  const text = await textOf(file)
  if (text === undefined) return { reason: 'missing' }
  return typeof text === 'string' ? parse(text) : text
}

/** Macht Platz für eine neue Datei; `false`, wenn die alte stehen bleiben muss. */
export async function makeWay(file: string, content: object | { reason: UnusableReason }): Promise<boolean> {
  if (!('reason' in content) || content.reason === 'missing') return true
  if (content.reason !== 'broken') return false
  return succeeded(rename(file, `${file}.corrupt-${new Date().toISOString().replace(/[:.]/g, '-')}`))
}
