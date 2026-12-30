/**
 * Pfade auflösen und Orte außerhalb der Umgebung, durch die Tür (`door.ts`, agenten-zugriff/65). `resolve` gibt einen
 * Pfad heraus: Was der Aufrufer danach selbst damit tut, hält die Tür nicht mehr fest. Wer nur lesen oder schreiben
 * will, nimmt darum die Methoden mit Umgebung und Eintrag.
 */
import { realpath, stat } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import type { EntryPath } from '../../../shared/brands'
import type { Resolved } from '../../ports/environment-files'
import { contentRefusal, isClosed, type Door } from './door'
import * as at from './read'
import * as plain from './resolve'

const outside: Resolved = { kind: 'outside' }

/** Wie `resolve`; ein gesperrter Ort ist draußen, ein Verweis dorthin einer nach draußen. */
export async function resolveSeen(door: Door, environment: string, entry: unknown): Promise<Resolved> {
  const found = await plain.resolve(environment, entry)
  if (!door.closed || found.kind === 'outside') return found
  if (found.kind === 'unreachable') return (await door.closed(join(environment, String(entry)))) ? outside : found
  // Gefragt ist nach den aufgelösten Pfaden, die herausgehen, nicht noch einmal nach dem genannten.
  if (await door.closed(found.path, { follow: false })) return outside
  if (found.kind === 'absent' || (found.kind === 'link' && found.to === 'outside')) return found
  const target = found.kind === 'entry' ? found.target : found.path
  return (await door.closed(target)) ? { kind: 'link', path: found.path, to: 'outside' } : found
}

export async function referenceSeen(door: Door, environment: string, path: string): Promise<EntryPath | undefined> {
  return (await isClosed(door, join(environment, path))) ? undefined : plain.checkReference(environment, path)
}

export async function textSeenAt(
  door: Door,
  target: string,
  maxBytes: number,
  options: { follow?: boolean } = {}
): Promise<string | undefined> {
  if (!door.closed) return at.readTextAt(target, maxBytes, options)
  // Der genannte Pfad sagt nur, ob der Name auf der Liste der Zugangsdaten steht. Ob der Ort zu ist, fragt die Tür am
  // aufgelösten Ziel: Ein Pfad über einen Verweis sähe unter macOS und Windows sonst aus wie eben getauscht.
  if ((await contentRefusal(door, target))?.reason === 'credential-file') return undefined
  try {
    const real = options.follow ? await realpath(target) : join(await realpath(dirname(target)), basename(target))
    const text = await door.read(real, (path, opened) => at.readTextAt(path, maxBytes, { opened }))
    return typeof text === 'string' ? text : undefined
  } catch {
    return undefined
  }
}

export async function folderSeenAt(door: Door, path: string): Promise<boolean> {
  if (!door.closed) return at.folderAt(path)
  try {
    return (await door.look(await realpath(path), async (found) => (await stat(found)).isDirectory())) === true
  } catch {
    return false
  }
}
