/**
 * Wie der Datei-Port an ein aufgelöstes Ziel kommt (agenten-zugriff/65, M2-68). Für den Besitzer und Minimaps eigene
 * Dienste ist das Ziel der Pfad selbst (`openDoor`). Für jeden anderen steht vor dem Zugriff die Frage, ob der Ort zu
 * ist, und zwischen Frage und Zugriff darf niemand einen Verweis tauschen:
 *
 * - `heldDoor` (Linux mit `/proc`): Der Ordner des Ziels bleibt offen. Sein wirklicher Ort steht in
 *   `/proc/self/fd/<n>`; danach fragt sie die Regel, und alles Weitere läuft über `/proc/self/fd/<n>/<name>`, ohne dem
 *   letzten Glied zu folgen. Ein Tausch trifft dann nur noch den Pfad, nicht mehr den Zugriff.
 * - `watchedDoor` (macOS, Windows, Linux ohne `/proc`): Node hat kein `openat`. Beim Lesen vergleicht sie den offenen
 *   Griff mit dem geprüften Pfad und dessen Ordnern, bevor der Inhalt herausgeht; sonst die Kennungen der Ordner
 *   unmittelbar davor und danach, im Zweifel `outside`. **Das schließt den Wettlauf nicht ganz:** Wer einen Ordner nach
 *   der ersten Prüfung tauscht und vor der zweiten zurücktauscht, den bemerkt sie nur beim Lesen einer Datei. Eine
 *   Liste kann dann fremde Namen nennen, und ein Schreiben oder Löschen kann woanders gewirkt haben; bemerkt sie den
 *   Tausch danach, sagt sie `outside`, macht aber nichts rückgängig. Gibt ein Netzlaufwerk keine Kennungen, bleibt nur
 *   der Vergleich der Pfade.
 *
 * Ein harter Link in den Datenordner ist für beide eine gewöhnliche Datei.
 */
import { constants, existsSync, type BigIntStats } from 'node:fs'
import { lstat, open, readlink, realpath, type FileHandle } from 'node:fs/promises'
import { basename, dirname } from 'node:path'
import type { ClosedAt } from '../../ports/data-folder'
import type { Refused } from '../../ports/environment-files'
import { platform } from '../platform'
import { held, heldEntry } from './held-path'
import { realPlaces } from './real-places'
import { marked } from './write'

export const outside: Refused<'outside'> = { reason: 'outside' }

/** Prüft den Griff einer eben geöffneten Datei, bevor jemand aus ihr liest; wirft, wenn sie nicht die geprüfte ist. */
export type Opened = (file: FileHandle) => Promise<void>

interface NearOptions {
  /** Auch zu, wenn Gesperrtes darin liegt: für Handlungen am ganzen Eintrag (Löschen, Verschieben). */
  tree?: boolean
  /** Die Handlung ändert etwas: Die App merkt sich das Schreiben am wirklichen Pfad (`marked`). */
  writes?: boolean
}

/**
 * Alle Ziele sind aufgelöst (`realpath`), nur das letzte Glied von `near` darf ein Verweis sein. Der Schritt bekommt den
 * Pfad, über den er zugreift, und benutzt keinen anderen.
 */
export interface Door {
  /** Liest eine Datei; der Schritt ruft `opened` mit ihrem Griff, bevor er liest. */
  read<T>(target: string, step: (path: string, opened: Opened) => Promise<T>): Promise<T | Refused<'outside'>>
  /** Sieht das Ziel selbst an, eine Datei oder einen Ordner samt Namen darin. */
  look<T>(target: string, step: (path: string) => Promise<T>): Promise<T | Refused<'outside'>>
  /** Handelt am Eintrag in seinem Ordner, ob es ihn gibt oder nicht; einem Verweis dort folgt der Schritt nicht. */
  near<T>(target: string, step: (path: string) => Promise<T>, options?: NearOptions): Promise<T | Refused<'outside'>>
  /** Die Regel; ohne eine ist alles offen. Allein nur für Antworten ohne Zugriff (es fehlt, es zeigt ins Leere). */
  closed?: ClosedAt
}

const unchecked: Opened = async () => {}

/** Ohne Regel: der Pfad, wie er ist. */
export const openDoor: Door = {
  read: (target, step) => step(target, unchecked),
  look: (target, step) => step(target),
  near: (target, step) => step(target)
}

const codeOf = (error: unknown): string | undefined => (error as NodeJS.ErrnoException | undefined)?.code

const changing = <T>(target: string, run: () => Promise<T>, { writes }: NearOptions): Promise<T> =>
  writes ? marked(target, run) : run()

/** Nur ein Ort, kein Lesen: braucht kein Leserecht und wartet nicht an einer Pipe. Node nennt die Zahl nicht. */
const O_PATH = 0o10000000

/** Hält `path` offen, ohne einem Verweis am Ende zu folgen; ein Verweis selbst ist dann, was offen ist. */
async function holding<T>(path: string, flags: number, run: (file: FileHandle) => Promise<T>): Promise<T> {
  const file = await open(path, O_PATH | constants.O_NOFOLLOW | flags)
  try {
    return await run(file)
  } finally {
    await file.close().catch(() => undefined)
  }
}

export function heldDoor(closed: ClosedAt): Door {
  /** Der Ordner des Ziels, offen und an seinem Ort; der Schritt bekommt den Pfad des Eintrags darin. */
  async function inFolder<T>(target: string, step: (path: string) => Promise<T>): Promise<T | Refused<'outside'>> {
    const folder = dirname(target)
    try {
      return await holding(folder, constants.O_DIRECTORY, async (file) =>
        (await readlink(held(file.fd))) === folder ? step(heldEntry(file.fd, basename(target))) : outside
      )
    } catch (error) {
      // Eben war er noch ein Ordner: Jetzt liegt dort ein Verweis oder etwas anderes.
      if (['ENOTDIR', 'ELOOP'].includes(codeOf(error) ?? '') && !(await isFolder(folder))) return outside
      throw error
    }
  }
  const near: Door['near'] = (target, step, options = {}) =>
    inFolder(target, async (path) => {
      if (await closed(path, { follow: false, tree: options.tree ?? false })) return outside
      return changing(target, () => step(path), options)
    })
  /** Hält das Ziel selbst offen. Ein Ordner kann seit der Frage nach ihm getauscht sein, darum fragt er für sich. */
  const itself = <T>(path: string, step: (path: string) => Promise<T>) =>
    holding(path, 0, async (file) => {
      const found = await file.stat()
      if (found.isSymbolicLink()) return outside
      return (await closed(found.isDirectory() ? held(file.fd) : path, { follow: false }))
        ? outside
        : step(held(file.fd))
    })
  return {
    closed,
    near,
    read: (target, step) => near(target, (path) => step(path, unchecked)),
    look: (target, step) =>
      dirname(target) === target ? itself(target, step) : inFolder(target, (path) => itself(path, step))
  }
}

const isFolder = (path: string): Promise<boolean> =>
  lstat(path).then(
    (found) => found.isDirectory(),
    () => false
  )

const idOf = ({ dev, ino }: BigIntStats): string => `${dev}:${ino}`

/** Die Kennungen eines Eintrags und aller Ordner darüber; `undefined`, wenn sein Ordner nicht mehr dort liegt. */
interface Chain {
  own: string | undefined
  folders: string
}
async function chainOf(target: string): Promise<Chain | undefined> {
  const folder = dirname(target)
  const [place, own] = await Promise.all([
    realPlaces.placeOf(folder),
    lstat(target, { bigint: true }).then(idOf, () => undefined)
  ])
  if (place?.missing !== 0 || place.path !== folder) return undefined
  return { own, folders: place.ids.join(' ') }
}

export function watchedDoor(closed: ClosedAt): Door {
  /** Die Kette, wenn der Ort offen ist. */
  async function allowed(target: string, tree = false): Promise<Chain | undefined> {
    const chain = await chainOf(target)
    return chain && !(await closed(target, { follow: false, tree })) ? chain : undefined
  }
  async function between<T>(
    target: string,
    step: (path: string) => Promise<T>,
    { same, ...options }: NearOptions & { same: (before: Chain, after: Chain) => boolean }
  ): Promise<T | Refused<'outside'>> {
    const before = await allowed(target, options.tree)
    if (!before) return outside
    const result = await changing(target, () => step(target), options)
    const after = await chainOf(target)
    return after && same(before, after) ? result : outside
  }
  const sameFolders = (before: Chain, after: Chain) => before.folders === after.folders
  const sameEntry = (before: Chain, after: Chain) => sameFolders(before, after) && before.own === after.own
  return {
    closed,
    near: (target, step, options = {}) => between(target, step, { ...options, same: sameFolders }),
    look: (target, step) => between(target, step, { same: sameEntry }),
    async read(target, step) {
      let swapped = false
      const checked: Opened = async (file) => {
        // Erst der Griff, dann die Fragen: Er muss die Datei halten, die an dem geprüften Pfad liegt.
        const own = idOf(await file.stat({ bigint: true }))
        const before = await allowed(target)
        const after = await chainOf(target)
        swapped = !before || !after || before.own !== own || !sameEntry(before, after)
        if (swapped) throw new Error('swapped')
      }
      try {
        const result = await step(target, checked)
        return swapped ? outside : result
      } catch (error) {
        if (swapped) return outside
        throw error
      }
    }
  }
}

const canHold = platform.id === 'linux' && existsSync('/proc/self/fd')

/** Die Tür des Systems für jemanden, dem nicht jeder Ort offen steht. */
export const guardedDoor = (closed: ClosedAt): Door => (canHold ? heldDoor(closed) : watchedDoor(closed))

/**
 * Der wirkliche Pfad eines Ordners, den der Aufrufer nennt (die Umgebung selbst); ohne Regel bleibt er, wie er ist.
 * Wirft, wenn es ihn nicht gibt.
 */
export const namedPlace = async (door: Door, path: string): Promise<string> => (door.closed ? realpath(path) : path)

/** Ob ein Ort zu ist, zu dem es keinen Zugriff gibt; ohne Regel ist er offen. */
export const isClosed = async (door: Door, ...asked: Parameters<ClosedAt>): Promise<boolean> =>
  (await door.closed?.(...asked)) === true
