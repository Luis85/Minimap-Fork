// Der Befehl `npm run chats:zurueck` (remote-control/375) ohne Prozess und Ausgabe: Er schreibt alle Chats aus den Dateien
// je Chat in die gemeinsame Datei zurück, die eine ältere App liest. Lesen und Prüfen macht der Code der App.
import {
  chmodSync,
  closeSync,
  copyFileSync,
  existsSync,
  fsyncSync,
  openSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  rmSync
} from 'node:fs'
import { join, resolve } from 'node:path'
import type { AppData } from '../../src/main/ports/app-data.ts'
import type { NativeEntry } from '../../src/main/ports/native-history.ts'
import { nodeChatFiles } from '../../src/main/adapters/app-data/chat-files.ts'
import { isSameChat } from '../../src/main/adapters/app-data/chat-compare.ts'
import { readChats } from '../../src/main/adapters/app-data/chat-reading.ts'
import { readStand, writeStand, type Stand } from '../../src/main/adapters/app-data/chat-stand.ts'
import { idOf, type ReadChat } from '../../src/main/adapters/app-data/chat-text.ts'
import { readJsonFileChecked, replaceWith, writeJsonFile } from '../../src/main/adapters/app-data/json-file.ts'
import { dropOldChats } from '../../src/main/adapters/app-data/old-chats.ts'
import { readOldChats, type OldChat } from '../../src/main/adapters/app-data/old-history.ts'
import { isReadBy, readersOf } from './older-readers.ts'

interface CommandResult {
  out: string
  err: string
  exitCode: 0 | 1 | 2
}
const usage = `Aufruf:
  npm run chats:zurueck -- <Ordner der App-Daten> [--einspielen]
Ohne --einspielen zählt der Befehl nur. Minimap muss beendet sein, auch der Server ohne Fenster.`

const WHOLE = 'native-sessions.json'
const TAIL = 'native-sessions-tail.json'
const OPTIONS = 'native-owner-options.json'
const DEVICES = 'native-allowed-by.json'
const retryBusy = process.platform === 'win32'
const failed = (err: string, exitCode: 1 | 2 = 1): CommandResult => ({ out: '', err, exitCode })

/** Unter Windows hält Chromium eine Datei ohne Freigabe offen; nach einem Absturz kann sie noch daliegen. */
function isHeldFile(path: string): boolean {
  if (!existsSync(path)) return false
  try {
    closeSync(openSync(path, 'r+'))
    return false
  } catch (error) {
    return (error as NodeJS.ErrnoException).code !== 'ENOENT'
  }
}
/** Läuft an diesem Ordner noch ein Minimap? Sonst hält Chromium dort einen Verweis mit der Prozessnummer. */
function isInUse(folder: string): boolean {
  if (process.platform === 'win32') return isHeldFile(join(folder, 'lockfile'))
  try {
    const pid = Number(readlinkSync(join(folder, 'SingletonLock')).split('-').at(-1))
    process.kill(pid, 0)
    return true
  } catch (error) {
    // Fremder Prozess: Er lebt, nur gehört er jemand anderem.
    return (error as NodeJS.ErrnoException).code === 'EPERM'
  }
}

function dataIn(folder: string): Pick<AppData, 'read'> {
  return {
    read(file) {
      const { value, corrupt } = readJsonFileChecked(join(folder, file))
      if (corrupt) return { ok: false, reason: 'corrupt' }
      if (value === undefined) return { ok: true, value }
      const { version: _version, ...rest } = value as Record<string, unknown>
      return { ok: true, value: rest }
    }
  }
}

/** Ein Eintrag, wie ihn die ältere App streng liest: Wahl und Gerät stehen dort in eigenen Dateien. */
function forOlder({ ownerOptions: _options, allowedBy: _device, ...entry }: NativeEntry): NativeEntry {
  return entry
}
const optionsOf = (entries: readonly NativeEntry[]) =>
  Object.fromEntries(
    entries.flatMap((entry) => {
      const { history } = entry.conversation
      const [turn, after] = [history.at(-1)?.commandId ?? null, history.at(-2)?.commandId ?? null]
      return entry.ownerOptions ? [[idOf(entry), { turn, after, options: entry.ownerOptions }]] : []
    })
  )
const devicesOf = (entries: readonly NativeEntry[]) =>
  Object.fromEntries(entries.flatMap((entry) => (entry.allowedBy ? [[idOf(entry), entry.allowedBy]] : [])))

const roundsIn = (entries: readonly NativeEntry[]): number =>
  entries.reduce((sum, { conversation }) => sum + conversation.history.length, 0)
const countOf = (entries: readonly NativeEntry[]): string => `${entries.length} Chats, ${roundsIn(entries)} Runden`

/** Beides zusammen: die Chats von hier und was nur im alten Bestand steht und hier nie gelöscht wurde. */
function together(here: ReadonlyMap<string, ReadChat>, old: readonly OldChat[], gone: readonly string[]) {
  const only = old.filter(({ entry }) => !here.has(idOf(entry)) && !gone.includes(idOf(entry)))
  return { entries: [...Array.from(here.values(), ({ entry }) => entry), ...only.map(({ entry }) => entry)], only }
}

const WRITE = '--einspielen'
/** Beginnt den Zusatz am Namen jeder Kopie, die ein Rückweg anlegt; danach folgt seine Zeit. */
const COPY = '.vor-rueckweg-'
/** Was in der gemeinsamen Datei steht, ohne ihre Versionsnummer. */
const contentOf = (entries: readonly NativeEntry[]) => ({ format: 1, entries: entries.map(forOlder) })

type Step<T> = { value: T } | { failed: string }
type WriteFile = typeof writeJsonFile

const UNMATCHED =
  'Eine ältere App hat im alten Bestand weitergearbeitet. Erst die neue App einmal starten und beenden: Sie gleicht beides ab.'

/** Warum der alte Bestand nicht überschrieben werden darf: Dort steht vielleicht etwas, das hier fehlt. */
function openDecision({ lost, old }: Pick<Stand, 'lost' | 'old'>, stamp: string): string | undefined {
  if (lost)
    return 'In den Einstellungen von Minimap ist noch offen, ob Chats aus dem alten Bestand zu übernehmen sind. Erst dort „Übernehmen“ wählen und Minimap einmal neu starten.'
  if (stamp && stamp !== old) return UNMATCHED
  return undefined
}

function openChats(folder: string) {
  const path = (name: string) => join(folder, name)
  const old = { whole: path(WHOLE), tail: path(TAIL) }
  return nodeChatFiles({ folder: path('native-chats'), old }, retryBusy, async () => false)
}
/** Der Stand, von dem aus es zurückgeht; oder warum das jetzt nicht geht. */
function standFor(files: ReturnType<typeof openChats>): Step<Stand> {
  const stand = readStand(files)
  if ('reason' in stand || !stand.value || stand.value.moving)
    return { failed: 'Der Stand des Umzugs ist nicht zu lesen oder unfertig. Erst Minimap einmal starten und beenden.' }
  const stamp = files.old.stamp()
  if ('reason' in stamp) return { failed: `${WHOLE} ist nicht zu lesen.` }
  const open = openDecision(stand.value, stamp.value)
  return open ? { failed: open } : { value: stand.value }
}
/** Liest beide Bestände. Scheitert etwas, ist nichts geändert. */
function readBoth(folder: string) {
  const files = openChats(folder)
  const found = standFor(files)
  if ('failed' in found) return found
  const stand = found.value
  const { gone } = stand
  // Lesen ändert hier nichts: Abschriften und Aufräumen macht erst Minimap selbst.
  const names = () => ({ value: readdirSync(join(folder, 'native-chats')).filter((name) => !name.endsWith('.neu')) })
  const read = readChats({ ...files, names, write: () => ({ value: true }) }, gone)
  if ('reason' in read) return { failed: 'Die Chats sind nicht zu lesen.' }
  const old = existsSync(join(folder, WHOLE)) ? readOldChats(dataIn(folder)) : { value: [] }
  if ('reason' in old) return { failed: `${WHOLE} ist nicht zu lesen (${old.reason}).` }
  const { chats, damaged, cut } = read.value
  // Beschädigte bleiben im alten Bestand, wie sie sind. Ist einer wieder zu lesen, fehlt ihm hier, was dort dazukam.
  if (stand.waits?.some((id) => chats.has(id))) return { failed: UNMATCHED }
  return { value: { files, stand, chats, damaged, cut, ...together(chats, old.value, gone) } }
}
type Both = Extract<ReturnType<typeof readBoth>, { value: unknown }>['value']

const summaryOf = ({ entries, only, damaged, cut }: Both): string[] => [
  `Gelesen: ${countOf(entries)}.`,
  ...(only.length ? [`Davon stehen ${only.length} nur im alten Bestand.`] : []),
  ...(cut.length
    ? [
        `${cut.length === 1 ? '1 Chat ist' : `${cut.length} Chats sind`} am Ende unvollständig; der Rest liegt unter native-chats.`
      ]
    : []),
  ...(damaged.size ? [`${damaged.size} beschädigte Dateien bleiben unter native-chats liegen.`] : [])
]

const written = (folder: string): string[] => [WHOLE, TAIL, OPTIONS, DEVICES].map((name) => join(folder, name))

/** Legt neben jede Datei, die der Rückweg überschreibt, eine geprüfte Kopie. Gelingt eine nicht, bleibt keine. */
function backUp(folder: string, suffix: string): Step<true> {
  const paths = written(folder).filter(existsSync)
  try {
    for (const path of paths) {
      copyFileSync(path, path + suffix)
      chmodSync(path + suffix, 0o600)
      const copy = openSync(path + suffix, 'r+')
      try {
        fsyncSync(copy)
      } finally {
        closeSync(copy)
      }
      if (!readFileSync(path + suffix).equals(readFileSync(path))) throw new Error('unvollständig')
    }
    return { value: true }
  } catch {
    for (const path of paths) rmSync(path + suffix, { force: true })
    return { failed: 'Die Sicherung gelang nicht, vielleicht ist die Platte voll. Geändert ist nichts.' }
  }
}
/** Nach einem Fehler wieder wie vorher. Umbenennen braucht keinen Platz, auch auf einer vollen Platte. */
function restore(folder: string, suffix: string): boolean {
  try {
    for (const path of written(folder)) {
      if (existsSync(path + suffix)) replaceWith(path + suffix, path, retryBusy)
      else rmSync(path, { force: true })
    }
    return true
  } catch {
    return false
  }
}

/**
 * Schreibt die gemeinsamen Dateien und liest sie zurück. Die große kommt zuerst: Sie enthält jeden Chat ganz, und ein altes
 * Ende zählt zu ihr nicht mehr. So steht auch nach einem Abbruch immer ein vollständiger Bestand da.
 */
function writeOld(folder: string, entries: readonly NativeEntry[], writeFile: WriteFile): OldChat[] | undefined {
  const write = (name: string, value: object) =>
    writeFile(join(folder, name), { version: 1, format: 1, ...value }, { retryBusy, compact: true })
  write(WHOLE, contentOf(entries))
  write(TAIL, { base: '', entries: [] })
  write(OPTIONS, { sessions: optionsOf(entries) })
  write(DEVICES, { sessions: devicesOf(entries) })
  const back = readOldChats(dataIn(folder))
  if ('reason' in back || back.value.length !== entries.length) return undefined
  const found = new Map(back.value.map(({ entry }) => [idOf(entry), entry]))
  const isBack = (entry: NativeEntry): boolean => {
    const other = found.get(idOf(entry))
    return !!other && isSameChat(entry, other)
  }
  return entries.every(isBack) ? back.value : undefined
}

/** Merkt sich, wie der alte Bestand jetzt aussieht. */
function isStamped(files: Both['files'], stand: Stand): boolean {
  const stamp = files.old.stamp()
  return 'value' in stamp && 'value' in writeStand(files, { ...stand, old: stamp.value })
}

/** Geht es später mit der neuen App weiter, übernimmt sie, was die ältere bis dahin ergänzt hat. */
function isNoted({ files, stand, chats }: Both, back: readonly OldChat[]): boolean {
  // Wer hier fehlt oder beschädigt ist, bleibt genannt: Sonst wüsste niemand mehr, dass er auch im alten Bestand steht.
  const seen = { ...stand.seen }
  for (const { entry, mark } of back) {
    const id = idOf(entry)
    const here = chats.get(id)?.last ?? stand.seen[id]?.here
    if (here !== undefined && !stand.waits?.includes(id)) seen[id] = { there: mark, here }
  }
  return isStamped(files, { ...stand, seen })
}

/** Liest Beta 9 diese Kopie? Eine unlesbare Datei zählt wie eine, die sie ablehnt. */
function isForBeta9(folder: string, copy: string, source: string): boolean {
  const { value } = readJsonFileChecked(join(folder, copy))
  const { version: _version, ...content } = (value ?? {}) as { entries?: unknown; version?: unknown }
  return Array.isArray(content.entries) && isReadBy('Beta 9', { ...content, entries: content.entries }, source)
}
const copiesIn = (folder: string): string[] =>
  readdirSync(folder)
    .filter((name) => name.startsWith(`${WHOLE}${COPY}`))
    .toSorted()

/**
 * Nimmt, was in der neuen Fassung gelöscht wurde, auch aus den Kopien aller Rückwege: Umbenannt zeigte eine ältere App es
 * sonst wieder. Zurück kommen die Kopien, bei denen das nicht gelang.
 */
function uncleaned(folder: string, gone: readonly string[]): string[] {
  if (!gone.length) return []
  return copiesIn(folder).filter((name) => {
    const files = { whole: join(folder, name), tail: join(folder, TAIL + name.slice(WHOLE.length)) }
    const isClean = dropOldChats({ files, ids: [...gone], retryBusy })
    for (const file of Object.values(files)) if (existsSync(file)) chmodSync(file, 0o600)
    return !isClean
  })
}

/**
 * Beta 9 liest den Bestand von vor dem Umzug, nicht das Ergebnis. Nach mehreren Rückwegen ist es die älteste Kopie, die
 * sie versteht: Die jüngeren enthalten schon, was ein Rückweg hineinschrieb.
 */
function wayToBeta9(folder: string, source: string): string[] {
  const copy = copiesIn(folder).find((name) => isForBeta9(folder, name, source))
  if (!copy) return []
  return [
    'Zurück zu Beta 9: Minimap beenden und den vorigen Bestand wieder an seinen Platz legen:',
    `  ${copy} umbenennen in ${WHOLE}`,
    'Darin fehlt, was seit dem Umzug dazukam.'
  ]
}

const startedMeanwhile = (isRestored: boolean, suffix: string): string =>
  isRestored
    ? 'Minimap wurde währenddessen gestartet. Der alte Bestand steht wieder da wie vorher. Minimap beenden und den Befehl wiederholen.'
    : `Minimap wurde währenddessen gestartet. Der alte Bestand liegt in den Dateien, die auf ${suffix} enden.`

/** `undefined`: Es gelang nicht ganz; der vorige Bestand gehört zurück an seinen Platz. */
function writeBack(
  folder: string,
  both: Both,
  { writeFile, suffix, source }: { writeFile: WriteFile; suffix: string; source: string }
): Step<string> | undefined {
  const back = writeOld(folder, both.entries, writeFile)
  // Startet Minimap währenddessen, gehört der Stand ihm: Den schreibt der Befehl dann nicht mehr.
  if (isInUse(folder)) return { failed: startedMeanwhile(restore(folder, suffix), suffix) }
  if (!back || !isNoted(both, back)) return undefined
  const left = uncleaned(folder, both.stand.gone)
  const lines = [
    `Zurückgeschrieben und verglichen: ${WHOLE}.`,
    `Was vorher dastand, liegt in ${folder} und endet auf ${suffix}, ohne die in Minimap gelöschten Chats.`,
    ...left.flatMap((name) => [
      `Nicht bereinigt, darin können gelöschte Chats stehen: ${name}`,
      'Bei ihnen vor der nächsten Nachricht den Zugriff prüfen: Es kann der des letzten Laufs sein.'
    ]),
    ...wayToBeta9(folder, source)
  ]
  return { value: lines.join('\n') }
}

function putBack(folder: string, both: Both, writeFile: WriteFile, source: string): Step<string> {
  const suffix = `${COPY}${new Date().toISOString().replaceAll(/[:.]/g, '-')}`
  const saved = backUp(folder, suffix)
  if ('failed' in saved) return saved
  // Lesen und Sichern dauern: Inzwischen kann jemand Minimap gestartet haben.
  if (isInUse(folder)) {
    for (const path of written(folder)) rmSync(path + suffix, { force: true })
    return { failed: 'Minimap wurde inzwischen gestartet. Geändert ist nichts.' }
  }
  try {
    const done = writeBack(folder, both, { writeFile, suffix, source })
    if (done) return done
  } catch {
    // Unten steht, wie es danach aussieht.
  }
  const isRestored = restore(folder, suffix)
  // Die Dateien haben jetzt eine neue Zeit; ohne den Vermerk hieße es beim nächsten Mal, eine ältere App war dort.
  if (isRestored) isStamped(both.files, both.stand)
  return {
    failed: isRestored
      ? 'Das Zurückschreiben gelang nicht, vielleicht ist die Platte voll. Der alte Bestand steht wieder da wie vorher.'
      : `Das Zurückschreiben gelang nicht. Der alte Bestand liegt in den Dateien, die auf ${suffix} enden.`
  }
}

/** Warum es an diesem Ordner gar nicht losgeht. */
function hindranceAt(folder: string): string | undefined {
  if (!existsSync(join(folder, 'native-chats', 'stand.json')))
    return `In ${folder} liegen keine Chats je Datei. Eine ältere App liest dort alles.`
  if (isInUse(folder)) return 'Minimap läuft noch mit diesem Ordner. Erst beenden, auch den Server ohne Fenster.'
  return undefined
}

/** `write`: schreibt eine Datei; im Test eine, die scheitert. `source`: der Ordner dieser Datei, aus dem Bündel nicht zu finden. */
export function runChatsBack(
  args: readonly string[],
  cwd: string,
  { write = writeJsonFile, source = import.meta.dirname }: { write?: WriteFile; source?: string } = {}
): CommandResult {
  const [place, ...rest] = args.filter((arg) => arg !== WRITE)
  if (!place || rest.length) return failed(usage, 2)
  const folder = resolve(cwd, place)
  const hindrance = hindranceAt(folder)
  if (hindrance) return failed(hindrance)
  const both = readBoth(folder)
  if ('failed' in both) return failed(`${both.failed} Geändert ist nichts.`)
  const readers = readersOf(contentOf(both.value.entries), source)
  const done = args.includes(WRITE)
    ? putBack(folder, both.value, write, source)
    : { value: `Geschrieben ist nichts; dafür ${WRITE} anhängen.` }
  if ('failed' in done) return failed(done.failed)
  return { out: [...summaryOf(both.value), ...readers, done.value].join('\n'), err: '', exitCode: 0 }
}
