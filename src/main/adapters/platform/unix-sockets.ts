/**
 * Lauscht gerade jemand an einem Socket (Linux, agenten-zugriff/33)? Gelesen aus `/proc/net/unix`, synchron und ohne
 * Verbindung: Ein zweiter Start der App muss es wissen, bevor Electron die Anzeige öffnet und daran womöglich endet.
 * Eine Datei allein sagt es nicht: Nach einem Absturz bleibt sie liegen.
 */
import { readFileSync } from 'node:fs'
import { posix } from 'node:path'

/** Das Kennzeichen eines lauschenden Sockets in der Spalte `Flags` (`__SO_ACCEPTCON`); Verbindungen tragen es nicht. */
const LISTENING = '00010000'

/** Num, RefCount, Protocol, Flags, Type, St, Inode, Path; der Pfad kann Leerzeichen enthalten. */
const LINE = /^\S+ \S+ \S+ (\S+) \S+ \S+ +\d+ (.+)$/

/** Die Pfade aller lauschenden Sockets; ein `@` vorn steht für einen abstrakten. */
export function listeningSockets(table: string): Set<string> {
  const found = new Set<string>()
  for (const line of table.split('\n')) {
    const [, flags, path] = LINE.exec(line) ?? []
    if (flags === LISTENING && path) found.add(path)
  }
  return found
}

export function socketListens(path: string): boolean {
  try {
    return listeningSockets(readFileSync('/proc/net/unix', 'utf8')).has(path)
  } catch {
    return false
  }
}

/**
 * Hat dieser Prozess eine Anzeige, die antwortet? Bei X über das Netz (`ssh -X`) lässt es sich so nicht feststellen;
 * dann ja, und Electron merkt es selbst.
 */
export function seesDisplay(
  env: Readonly<Record<string, string | undefined>> = process.env,
  listens: (path: string) => boolean = socketListens
): boolean {
  const { DISPLAY: display, WAYLAND_DISPLAY: wayland, XDG_RUNTIME_DIR: runtime = '/' } = env
  if (wayland && listens(posix.resolve(runtime, wayland))) return true
  if (!display) return false
  const local = /^(?:unix)?:(\d+)(?:\.\d+)?$/.exec(display)
  if (!local) return true
  const path = `/tmp/.X11-unix/X${local[1]}`
  return listens(path) || listens(`@${path}`)
}
