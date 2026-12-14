// Bausteine für `scripts/dev/live.mjs`: Zustand der gestarteten Dev-App, Profil und
// Befehlszeile. Ohne Playwright und ohne Prozesse, damit sie sich einzeln prüfen lassen.
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

/** Hier liegen Zustand, Protokoll und Bilder der Live-Prüfung, außerhalb des Repos. */
export const liveRoot = (base = tmpdir()) => join(base, 'minimap-live')

/** Der Port, unter dem die Dev-App ihr DevTools-Protokoll anbietet. */
const defaultPort = 9333

/**
 * Die Befehlszeile: der Befehl, seine Wörter und die Schalter `--name=wert`
 * oder `--name` (dann `true`).
 * @param {readonly string[]} argv
 */
export function parseLiveArgs(argv) {
  /** @type {string[]} */
  const words = []
  /** @type {Record<string, string | true>} */
  const flags = {}
  for (const arg of argv) {
    const flag = /^--([\w-]+)(?:=(.*))?$/.exec(arg)
    if (flag) flags[flag[1] ?? ''] = flag[2] ?? true
    else words.push(arg)
  }
  const [command = 'help', ...rest] = words
  return { command, words: rest, flags }
}

/**
 * Die Dateien eines frischen Profils: Die App öffnet `folder` als zuletzt
 * benutzte Umgebung und bietet keine Einrichtung an. Ohne Ordner startet sie
 * auf der Startseite.
 * @param {string | undefined} folder
 * @param {number} now
 */
export function seedProfile(folder, now) {
  /** @type {Record<string, string>} */
  const files = { 'settings.json': JSON.stringify({ setupAutoOffer: false }) }
  if (folder) files['environments.json'] = JSON.stringify([{ path: resolve(folder), openedAt: now }])
  return files
}

/**
 * Die Argumente für `electron-vite dev`: Remote-Debugging und, nach `--`, das
 * Profil der App. Mit dem eigenen Profil greift die Sperre gegen eine zweite
 * Instanz nicht: Die Minimap des Nutzers darf daneben offen sein. Ohne Profil
 * nimmt die App das echte des Nutzers.
 * @param {number} port
 * @param {string | undefined} profile
 */
export function devArgs(port, profile) {
  const debug = ['dev', '--remoteDebuggingPort', String(port)]
  return profile ? [...debug, '--', `--user-data-dir=${profile}`] : debug
}

/**
 * Raster für den Kontaktbogen eines Films: höchstens `columns` Bilder je Zeile.
 * @param {number} count
 * @param {number} columns
 */
export function sheetGrid(count, columns = 4) {
  const cols = Math.max(1, Math.min(columns, count))
  return { cols, rows: Math.ceil(count / cols) }
}

/** @param {Record<string, string | true>} flags */
const text = (flags, name) => (typeof flags[name] === 'string' ? /** @type {string} */ (flags[name]) : undefined)

/**
 * Optionen von `start`: Port (Vorgabe 9333), echtes Profil (`--profile=real`) und der Ordner,
 * der im Testprofil als Umgebung eingetragen wird.
 * @param {Record<string, string | true>} flags
 */
export function startOptions(flags) {
  return {
    port: Number(text(flags, 'port') ?? defaultPort),
    real: flags.profile === 'real',
    folder: text(flags, 'folder')
  }
}

/**
 * Optionen von `film`: Bilder, Abstand in ms, jedes wievielte auf den Kontaktbogen, Ausschnitt.
 * @param {Record<string, string | true>} flags
 */
export function filmOptions(flags) {
  return {
    frames: Number(text(flags, 'frames') ?? 40),
    every: Number(text(flags, 'every') ?? 150),
    step: Number(text(flags, 'step') ?? 5),
    clip: text(flags, 'clip')
  }
}

/**
 * Breite eines PNG in Pixeln, aus dem IHDR-Kopf (Bytes 16 bis 19).
 * @param {Uint8Array} bytes
 */
export function pngWidth(bytes) {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(16)
}

/**
 * Spalten des Kontaktbogens: so viele Bilder nebeneinander, dass er etwa 2400 Pixel breit
 * bleibt, mindestens eins, höchstens vier.
 * @param {number} width Breite eines Bildes in Pixeln
 */
export function sheetColumns(width) {
  return Math.max(1, Math.min(4, Math.floor(2400 / Math.max(1, width))))
}
