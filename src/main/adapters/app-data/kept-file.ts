/**
 * Was die Dateien des Profils gemeinsam haben, die Rechte tragen (Geräte, bekanntes Zertifikat): Lesen mit einem Grund und
 * Platz machen vor dem Ersetzen, ohne den Inhalt einer kaputten oder neueren Datei zu verlieren (A28).
 */
import { readFile, rename } from 'node:fs/promises'
import type { WriteFailure } from '../../ports/write-failure'
import { systemCode, writePrivateFile } from '../private-file'

/** Die Datei ist da, lässt sich aber nicht lesen; `code` ist der Fehler des Systems. */
interface Unread {
  readonly reason: 'io'
  readonly code?: string
}
/** `broken`: gelesen, aber nicht diese Datei; `newer`: von einer neueren Fassung. */
type Unusable = Unread | { readonly reason: 'missing' | 'broken' | 'newer' }

/** Löschen oder Umbenennen; der Fehler wird ein Ergebnis wie beim Schreiben. */
export const succeeded = (work: Promise<unknown>): Promise<{ ok: true } | WriteFailure> =>
  work.then(
    () => ({ ok: true }) as const,
    (error: unknown) => ({ reason: 'write-failed', ...systemCode(error) }) as const
  )

/** Der Text einer Datei; `undefined`, wenn es sie nicht gibt. */
export async function textOf(file: string): Promise<string | undefined | Unread> {
  try {
    return await readFile(file, 'utf8')
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'ENOENT' ? undefined : { reason: 'io', ...systemCode(error) }
  }
}

/** Der Inhalt einer Datei, wie `parse` ihn versteht. */
export async function contentOf<Content extends object>(
  file: string,
  parse: (text: string) => Content | { reason: 'broken' | 'newer' }
): Promise<Content | Unusable> {
  const text = await textOf(file)
  if (text === undefined) return { reason: 'missing' }
  return typeof text === 'string' ? parse(text) : text
}

/** Ersetzt den Inhalt; eine kaputte Datei bleibt als Sicherung daneben, eine ungelesene oder neuere bleibt stehen. */
export async function replaceKept(
  file: string,
  content: object | Unusable,
  text: string
): Promise<{ ok: true } | WriteFailure> {
  if ('reason' in content && content.reason !== 'missing') {
    if (content.reason !== 'broken') return { reason: 'write-failed', ...('code' in content && { code: content.code }) }
    const moved = await succeeded(rename(file, `${file}.corrupt-${new Date().toISOString().replace(/[:.]/g, '-')}`))
    if ('reason' in moved) return moved
  }
  return writePrivateFile(file, text)
}
