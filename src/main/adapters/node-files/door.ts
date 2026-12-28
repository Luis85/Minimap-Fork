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
import type { Closed, ClosedAt } from '../../ports/data-folder'
import type { Refused } from '../../ports/environment-files'
import { platform } from '../platform'
import { held, heldEntry } from './held-path'
import { realPlaces } from './real-places'
import { marked } from './write'

export const outside: Refused<'outside'> = { reason: 'outside' }

/** Warum die Tür zu ist: Der Ort ist gesperrt, oder die Datei enthält Zugangsdaten (agenten-zugriff/73). */
export type DoorRefusal = Refused<'outside' | 'credential-file'>
const credentialFile: Refused<'credential-file'> = { reason: 'credential-file' }

/** Der Grund zu einer Antwort der Regel; `undefined`, wenn offen ist. */
const refusalOf = (closed: Closed | undefined): DoorRefusal | undefined => {
  if (!closed) return undefined
  return closed === 'credential-file' ? credentialFile : outside
}

/** Prüft den Griff einer eben geöffneten Datei, bevor jemand aus ihr liest; wirft, wenn sie nicht die geprüfte ist. */
export type Opened = (file: FileHandle) => Promise<void>

interface NearOptions {
  /** Auch zu, wenn Gesperrtes darin liegt: für Handlungen am ganzen Eintrag (Löschen, Verschieben). */
  tree?: boolean
  /** Die Handlung ändert etwas: Die App merkt sich das Schreiben am wirklichen Pfad (`marked`). */
  writes?: boolean
  /**
   * Zählt der Inhalt? Ohne Angabe bei jedem Lesen und Schreiben: Wer eine Datei mit Zugangsdaten umbenennen oder
   * überschreiben darf, liest sie danach. `false` nur für Ordner und für `.worktreeinclude`, wo die Datei ihren Namen
   * behält und niemand ihren Inhalt bekommt.
   */
  content?: boolean
}

/**
 * Alle Ziele sind aufgelöst (`realpath`), nur das letzte Glied von `near` darf ein Verweis sein. Der Schritt bekommt den
 * Pfad, über den er zugreift, und benutzt keinen anderen.
 */
export interface Door {
  /** Liest eine Datei; der Schritt ruft `opened` mit ihrem Griff, bevor er liest. */
  read<T>(
    target: string,
    step: (path: string, opened: Opened) => Promise<T>,
    options?: Pick<NearOptions, 'content'>
  ): Promise<T | DoorRefusal>
  /** Sieht das Ziel selbst an, eine Datei oder einen Ordner samt Namen darin. */
  look<T>(target: string, step: (path: string) => Promise<T>): Promise<T | DoorRefusal>
  /** Handelt am Eintrag in seinem Ordner, ob es ihn gibt oder nicht; einem Verweis dort folgt der Schritt nicht. */
  near<T>(target: string, step: (path: string) => Promise<T>, options?: NearOptions): Promise<T | DoorRefusal>
  /** Dieselbe Tür für Einträge dieses Projekts: Ab ihm zählen die Pfade der Liste der Zugangsdaten (agenten-zugriff/73). */
  within(project: string): Door
  /** Die Regel; ohne eine ist alles offen. Allein nur für Antworten ohne Zugriff (es fehlt, es zeigt ins Leere). */
  closed?: ClosedAt
}

const unchecked: Opened = async () => {}

/** Ohne Regel: der Pfad, wie er ist. */
export const openDoor: Door = {
  read: (target, step) => step(target, unchecked),
  look: (target, step) => step(target),
  near: (target, step) => step(target),
  within: () => openDoor
}

function inProject(closed: ClosedAt, project: string): ClosedAt {
  const own = <Options extends { projects?: readonly string[] }>(options: Options): Options => ({
    ...options,
    projects: [...(options.projects ?? []), project]
  })
  const { filesIn } = closed
  return Object.assign(
    ((path, options = {}) => closed(path, own(options))) satisfies ClosedAt,
    filesIn && { filesIn: ((folder, options = {}) => filesIn(folder, own(options))) satisfies ClosedAt['filesIn'] }
  )
}

const codeOf = (error: unknown): string | undefined => (error as NodeJS.ErrnoException | undefined)?.code

const askedFor = ({ tree = false, writes = false, content = writes }: NearOptions) => ({ follow: false, tree, content })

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
  async function inFolder<T>(target: string, step: (path: string) => Promise<T>): Promise<T | DoorRefusal> {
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
      const refused = refusalOf(await closed(path, askedFor(options)))
      return refused ?? changing(target, () => step(path), options)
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
    within: (project) => heldDoor(inProject(closed, project)),
    near,
    read: (target, step, { content = true } = {}) => near(target, (path) => step(path, unchecked), { content }),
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
  /** Die Kette, wenn der Ort offen ist, sonst der Grund. */
  async function allowed(target: string, options: NearOptions = {}): Promise<Chain | DoorRefusal> {
    const chain = await chainOf(target)
    return (chain ? refusalOf(await closed(target, askedFor(options))) : outside) ?? (chain as Chain)
  }
  async function between<T>(
    target: string,
    step: (path: string) => Promise<T>,
    { same, ...options }: NearOptions & { same: (before: Chain, after: Chain) => boolean }
  ): Promise<T | DoorRefusal> {
    const before = await allowed(target, options)
    if ('reason' in before) return before
    const result = await changing(target, () => step(target), options)
    const after = await chainOf(target)
    return after && same(before, after) ? result : outside
  }
  const sameFolders = (before: Chain, after: Chain) => before.folders === after.folders
  const sameEntry = (before: Chain, after: Chain) => sameFolders(before, after) && before.own === after.own
  return {
    closed,
    within: (project) => watchedDoor(inProject(closed, project)),
    near: (target, step, options = {}) => between(target, step, { ...options, same: sameFolders }),
    look: (target, step) => between(target, step, { same: sameEntry }),
    async read(target, step, { content = true } = {}) {
      let refused: DoorRefusal | undefined
      const checked: Opened = async (file) => {
        // Erst der Griff, dann die Fragen: Er muss die Datei halten, die an dem geprüften Pfad liegt.
        const own = idOf(await file.stat({ bigint: true }))
        const before = await allowed(target, { content })
        const after = await chainOf(target)
        if ('reason' in before) refused = before
        else if (!after || before.own !== own || !sameEntry(before, after)) refused = outside
        if (refused) throw new Error('refused')
      }
      try {
        const result = await step(target, checked)
        return refused ?? result
      } catch (error) {
        if (refused) return refused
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
  !!(await door.closed?.(...asked))

/**
 * Warum es zum Eintrag `path`, wie der Aufrufer ihn nennt, keinen Inhalt gibt. Vor dem Auflösen gefragt, denn die Tür
 * kennt nur das Ziel: Ein Verweis `.env` auf eine Datei mit anderem Namen ist auch zu.
 */
export const contentRefusal = async (door: Door, path: string): Promise<DoorRefusal | undefined> =>
  refusalOf(await door.closed?.(path, { content: true }))
