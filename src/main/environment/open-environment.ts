/**
 * Eine Umgebung öffnen: Ordner prüfen, Fenster zeigen, Öffnen merken und das
 * Fenster schließen, von dem man kommt. Ein Kern ohne Fenster öffnet sie ohne
 * all das (`openWithoutWindow`, agenten-zugriff/47).
 */
import { constants } from 'node:fs'
import { access, realpath, stat } from 'node:fs/promises'
import { folderProbe } from '../../shared/accounts/folder-answer'
import type { RecentEnvironment } from '../../shared/environment'
import { absolutePath, type AbsolutePath, type ConnectionId } from '../../shared/brands'
import type { Refused } from '../../shared/file-problem'
import type { SandboxFacts } from '../../shared/sandbox/model'
import type { RecentEnvironments, StoredEntry } from '../ports/recents'
import { detailOf, showNotice } from '../page/window-notice'
import type { DialogHost } from '../ports/host-dialog'
import { messages } from '../../shared/i18n/current'
import { asObject } from '../../shared/util/as-object'
import {
  isRecentEnvironment,
  listRecentEnvironments,
  markMissing,
  toEnvironment,
  type RecentEntry
} from './recent-environments'
import type { WindowConnection } from '../ports/connection'
import type { ClosePermission, OpenEnvironment, WindowRegistry } from '../ports/window-registry'

/**
 * Was nur die Fenster von Electron können (`windows.ts`): ein Umgebungs-Fenster
 * anlegen und der Startseite die Liste melden. Fenster anlegen gehört nicht zum
 * Fenster-Register (architecture/61).
 */
interface EnvironmentWindows {
  /** Öffnet das Fenster der Umgebung oder holt es nach vorn; `opened`: neu angelegt. */
  show(environment: OpenEnvironment): { page: WindowConnection; opened: boolean }
  /** Die Startseite zeigt die neue Liste, falls sie offen ist. */
  showRecent(environments: RecentEnvironment[]): void
}

/**
 * Ob es den Ordner einer Umgebung gibt, auch über einen Verweis. Er gehört zu
 * keiner Umgebung, darum nicht über den Datei-Port (architecture/54). Asynchron:
 * Ein Netzpfad, der nicht antwortet, hält so nichts an (reliability/10).
 */
async function isFolderNow(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isDirectory()
  } catch {
    return false
  }
}

/**
 * Der Ordner einer Umgebung, wie jedes Öffnen ihn nimmt: Verweise aufgelöst, ein Ordner, und lesbar. Wirft, wenn er sich nicht öffnen lässt; `claim` läuft vor der Prüfung.
 */
async function openableFolder(
  path: string,
  claim: (resolved: AbsolutePath) => Promise<void> = async () => {}
): Promise<AbsolutePath> {
  // Ein Ordner hat so nur einen Pfad, auch wenn ein Verweis auf ihn zeigt.
  const resolved = absolutePath(await realpath(path))
  await claim(resolved)
  if (!(await stat(resolved)).isDirectory()) throw new Error(messages().dialogs.environment.notAFolder(path))
  // Ohne diese Rechte bliebe der Explorer leer.
  await access(resolved, constants.R_OK | constants.X_OK)
  return resolved
}

/** Eine Umgebung ohne Fenster: ihr Ordner und die Frage, ob es ihn noch gibt. */
interface Unseen {
  readonly folder: AbsolutePath
  /** Antwortet der Ordner nicht, etwa auf einem Netzlaufwerk, hält er nur den ersten Aufruf kurz auf. */
  readonly probe: ReturnType<typeof folderProbe>
}

const unseen = (folder: AbsolutePath): Unseen => ({
  folder,
  probe: folderProbe(async () => {
    if (!(await stat(folder)).isDirectory()) throw Object.assign(new Error('not a folder'), { code: 'ENOTDIR' })
  })
})

/** Fehlt der Ordner sicher? Ein anderer Fehler heißt nur, dass er sich gerade nicht lesen lässt. */
async function isGone({ probe }: Unseen): Promise<boolean> {
  const look = await probe.ask()
  return !!look && 'error' in look && ['ENOENT', 'ENOTDIR'].includes(String(asObject(look.error)['code']))
}

/** Was das Öffnen von außen braucht. Kommt aus dem Zusammenbau (`app/compose.ts`). */
interface EnvironmentOpenerParts {
  recents: RecentEnvironments
  dialog: Pick<DialogHost, 'message' | 'chooseFolder'>
  registry: Pick<WindowRegistry, 'closePage' | 'environmentOf' | 'environmentPages'>
  windows: EnvironmentWindows
  /** Fragt vor dem Wechsel nach laufenden Shells und Aufträgen, ohne sie schon zu beenden. */
  mayCloseShells(page: WindowConnection): Promise<ClosePermission | false>
  /** Was über den Ordner als Sandbox-Projekt gilt; `undefined` für jeden anderen (`sandbox/sandboxes.ts`). */
  sandboxOf?(path: AbsolutePath): Promise<SandboxFacts | undefined>
  /** Läuft vor jedem Öffnen: Danach löscht oder verschiebt dort nichts mehr im Hintergrund (`sandbox/orphans.ts`). */
  beforeOpen?(path: AbsolutePath): Promise<void>
  /** Eine Umgebung ist ohne Fenster offen (`openWithoutWindow`). */
  openedWithoutWindow?(): void
  /** Eine Umgebung ohne Fenster ist nicht mehr offen: Ihren Ordner gibt es nicht mehr. */
  closedWithoutWindow?(): void
  /** Arbeitet dort noch etwas? Dann bleibt eine Umgebung ohne Fenster offen, auch wenn ihr Ordner fehlt. */
  worksIn?(folder: AbsolutePath): Promise<boolean>
}

/**
 * Das Öffnen von Umgebungen, einmal im Zusammenbau angelegt. Was eben aus der
 * Liste fiel und welche Ordnerauswahl läuft, gehört zu diesem Objekt.
 */
export function createEnvironmentOpener({
  recents,
  dialog,
  registry,
  windows,
  mayCloseShells,
  sandboxOf = async () => undefined,
  beforeOpen = async () => {},
  openedWithoutWindow = () => {},
  closedWithoutWindow = () => {},
  worksIn = async () => false
}: EnvironmentOpenerParts) {
  /** Die Pfade, deren Ordner beim letzten Prüfen fehlte. Die Liste entsteht ohne Warten, „fehlt“ kommt nach. */
  const missing = new Set<string>()

  /** Mit Hinweis an jedem Eintrag, dessen Ordner beim letzten Prüfen fehlte (U19). */
  function recentEnvironments(): RecentEntry[] {
    return markMissing(listRecentEnvironments(recents), (path) => !missing.has(path))
  }

  /** Prüft die Ordner der Liste und gibt der Startseite die Liste neu, wenn sich ein Hinweis ändert. */
  async function refreshMissing(): Promise<void> {
    const paths = listRecentEnvironments(recents).map((entry) => entry.path)
    const gone = new Set(
      (await Promise.all(paths.map(async (path) => ((await isFolderNow(path)) ? null : path)))).filter(
        (path) => path !== null
      )
    )
    if (gone.size === missing.size && [...gone].every((path) => missing.has(path))) return
    missing.clear()
    for (const path of gone) missing.add(path)
    windows.showRecent(recentEnvironments())
  }

  /** Eben entfernte Einträge mit ihrer Zeit, nach Pfad. Nur sie lassen sich zurückholen. */
  const forgotten = new Map<string, StoredEntry>()

  /** Nimmt die Umgebung aus der Liste. Die Startseite zeigt danach die neue Liste. */
  function forgetRecentEnvironment(path: string): void {
    const result = recents.forget(path)
    if ('reason' in result) return
    const removed = result.value
    missing.delete(path)
    if (removed) forgotten.set(removed.path, removed)
    windows.showRecent(recentEnvironments())
  }

  /**
   * Holt einen eben entfernten Eintrag zurück (U19). Pfad und Zeit kommen aus dem
   * Hauptprozess, nicht aus der Oberfläche: Sie kann so keinen fremden Pfad in die
   * Liste schreiben, den die App danach bei jedem Start prüft.
   */
  function restoreRecentEnvironment(entry: { path: string }): void {
    const removed = forgotten.get(entry.path)
    if (removed === undefined) return
    if ('reason' in recents.restore(removed)) return
    forgotten.delete(entry.path)
    windows.showRecent(recentEnvironments())
  }

  /** Diese Ordner sind gelöscht: „Rückgängig“ holt ihren Eintrag nicht zurück (sandbox-projekt/08). */
  function dropForgotten(gone: (path: string) => boolean): void {
    for (const path of forgotten.keys()) if (gone(path)) forgotten.delete(path)
  }

  /** Ob der Eintrag jetzt offen werden kann. Räumte das Aufräumen ihn eben weg, zeigt die Startseite die neue Liste. */
  async function reserve(path: string): Promise<boolean> {
    const entry = recentEnvironments().find((recent) => recent.path === path)
    if (!entry) return false
    await beforeOpen(entry.path)
    if (isRecentEnvironment(recents, path)) return true
    windows.showRecent(recentEnvironments())
    return false
  }

  /**
   * Öffnet einen Eintrag der Liste. Pfade, die nicht in der Liste stehen, öffnet
   * die Oberfläche nicht: Neue Ordner kommen nur über den Dialog. Fehlt sein Ordner
   * inzwischen, zeigt die Startseite das an der Karte, ohne System-Dialog (U19).
   */
  async function openRecentEnvironment(path: string, origin: WindowConnection | null): Promise<void> {
    if (!(await reserve(path))) return
    if (!(await isFolderNow(path))) {
      missing.add(path)
      windows.showRecent(recentEnvironments())
      return
    }
    await openEnvironment(path, origin)
  }

  /**
   * Wie `openRecentEnvironment`, für den Umschalter der Titelzeile: Das fragende
   * Fenster bleibt offen. Fehlt der Ordner, sagt das ein Hinweis in ihm; die
   * Startseite ist ja nicht zu sehen.
   */
  async function openRecentEnvironmentBeside(path: string, origin: WindowConnection | null): Promise<void> {
    if (!(await reserve(path))) return
    await openEnvironment(path, origin, { keepOrigin: true })
  }

  /** Als Hinweis im Fenster, solange es offen ist (U8); ohne Fenster als Dialog. */
  function showError(parent: WindowConnection | null, message: string, error: unknown): void {
    showNotice(dialog, parent, { message, detail: detailOf(error) })
  }

  /** Fenster, deren Rückfrage zu den Shells vor einem Wechsel noch aussteht, nach der Kennung ihrer Verbindung. */
  const leaving = new Set<ConnectionId>()

  /**
   * Schließt der Wechsel `origin`, fragt er vor dem Öffnen nach den Shells, in
   * denen ein Programm läuft (terminal/44, Entscheidung 18, entschieden
   * 2026-12-10): Ablehnen lässt alles, wie es war, ohne zweites Fenster. Ein
   * zweiter Klick, solange die Frage aussteht, tut nichts.
   */
  async function mayLeave(origin: WindowConnection, target: AbsolutePath): Promise<ClosePermission | false> {
    // Der Ordner des eigenen Fensters: Es bleibt, also fragt nichts.
    if (registry.environmentOf(origin)?.path === target) return true
    if (leaving.has(origin.id)) return false
    leaving.add(origin.id)
    try {
      return await mayCloseShells(origin)
    } finally {
      leaving.delete(origin.id)
    }
  }

  /**
   * `origin` ist das Fenster, von dem man kommt, die Startseite oder eine
   * Umgebung. Es schließt sich, sobald das Fenster der gewählten Umgebung da ist;
   * nach seinen Shells fragt es vorher (`mayLeave`). Seine Sessions laufen
   * weiter: Mit ihm enden nur seine `attach`-Prozesse.
   * Mit `keepOrigin` bleibt es offen und wird auch nicht gefragt (Umschalter der
   * Titelzeile, app-rahmen/29): Es schließt dann nichts, also fragt auch nichts.
   */
  async function openEnvironment(
    path: string,
    origin: WindowConnection | null,
    { keepOrigin = false }: { keepOrigin?: boolean } = {}
  ): Promise<void> {
    let resolved: AbsolutePath
    try {
      resolved = await openableFolder(path, beforeOpen)
    } catch (error) {
      showError(origin, messages().dialogs.environment.cannotOpen, error)
      return
    }
    const sandbox = await sandboxOf(resolved)
    const closesOrigin = !keepOrigin && origin !== null
    const permission = closesOrigin ? await mayLeave(origin, resolved) : true
    if (!permission) return
    // Ab hier ohne `await`: Zwei schnelle Klicks ergeben nur ein Fenster.
    const { page, opened } = windows.show(toEnvironment(resolved, sandbox))
    // Der Ordner des eigenen Fensters: Es bleibt, wie es ist.
    if (page.id === origin?.id) return
    let notSaved: { error: unknown } | undefined
    if (opened) {
      try {
        const saved = recents.remember(resolved, Date.now(), sandbox)
        if ('reason' in saved) notSaved = { error: saved.reason }
        missing.delete(resolved)
        windows.showRecent(recentEnvironments())
      } catch (error) {
        notSaved = { error }
      }
    }
    // Erst jetzt, wo das Ziel da ist. Ein Doppelklick kann es schon geschlossen haben.
    if (closesOrigin) registry.closePage(origin.pageId, permission)
    // An dem Fenster, das bleibt.
    if (notSaved) {
      showError(page, messages().dialogs.environment.notSaved, notSaved.error)
    }
  }

  /** Die Umgebungen ohne Fenster (agenten-zugriff/47), je genanntem Pfad der Ordner, auf den er zeigt. */
  const withoutWindow = new Map<string, Unseen>()
  /**
   * Davon die Ordner, die ein Mensch öffnete, am Rechner oder vom Handy. Was nur ein Client-Token öffnete, sehen die
   * gekoppelten Geräte nicht (remote-control/369), und der nächste Start öffnet es nicht wieder.
   */
  const chosen = new Set<AbsolutePath>()
  /** Je Pfad eine Prüfung zugleich: Ein Netzpfad, der nicht antwortet, hält so nur einen Zugriff auf das Dateisystem. */
  const checking = new Map<string, Promise<AbsolutePath | undefined>>()

  /**
   * Schließt eine Umgebung ohne Fenster, deren Ordner es nicht mehr gibt, unter jedem Namen. Zeigt sie ein Fenster oder
   * arbeitet dort noch etwas, bleibt sie offen. Was ein anderer Aufruf während der Prüfung neu öffnete, bleibt auch.
   */
  async function closeIfGone(open: Unseen): Promise<boolean> {
    const before = [...withoutWindow].filter(([, { folder }]) => folder === open.folder)
    if (!(await isGone(open)) || (await worksIn(open.folder))) return false
    if (registry.environmentPages().some(({ environment }) => environment.path === open.folder)) return false
    const same = before.filter(([path, entry]) => withoutWindow.get(path) === entry)
    for (const [path] of same) withoutWindow.delete(path)
    if (![...withoutWindow.values()].some(({ folder }) => folder === open.folder)) chosen.delete(open.folder)
    // Schon geschlossen: Ein anderer Aufruf war schneller.
    if (same.length > 0) closedWithoutWindow()
    return true
  }

  /** Prüft den Ordner, je Pfad einmal zugleich; `undefined`, wenn er sich nicht öffnen lässt. */
  function checked(path: string): Promise<AbsolutePath | undefined> {
    const check =
      checking.get(path) ??
      openableFolder(path, beforeOpen)
        .catch(() => undefined)
        .finally(() => checking.delete(path))
    checking.set(path, check)
    return check
  }

  /**
   * Öffnet eine Umgebung ohne Fenster, bis die App endet oder ein Aufruf merkt, dass es ihren Ordner nicht mehr gibt (E80): für `minimap serve --folder` und den Ordner eines
   * Client-Tokens. Sie steht danach in `openEnvironments`, nicht in den zuletzt geöffneten, und niemand sieht einen
   * Hinweis. `stillWanted`: Gilt das Token nach der Prüfung noch? Sonst bleibt der Ordner zu. `by`: wer ihn öffnet.
   */
  async function openWithoutWindow(
    path: string,
    stillWanted: () => boolean = () => true,
    by: 'user' | 'client' = 'user'
  ): Promise<{ ok: true } | Refused<'folder-not-found'>> {
    const open = withoutWindow.get(path)
    const folder = open && !(await closeIfGone(open)) ? open.folder : await checked(path)
    if (!folder || !stillWanted()) return { reason: 'folder-not-found' }
    const isNew = !withoutWindow.has(path)
    const nowChosen = by === 'user' && !chosen.has(folder)
    if (isNew) withoutWindow.set(path, unseen(folder))
    if (nowChosen) chosen.add(folder)
    if (isNew || nowChosen) openedWithoutWindow()
    return { ok: true }
  }

  /** Jede offene Umgebung einmal, die der Fenster zuerst. */
  function openEnvironments(): readonly AbsolutePath[] {
    const shown = registry.environmentPages().map(({ environment }) => environment.path)
    return [...new Set([...shown, ...[...withoutWindow.values()].map(({ folder }) => folder)])]
  }

  /** Ebenso, ohne die, die nur ein Client-Token öffnete. */
  function chosenEnvironments(): readonly AbsolutePath[] {
    const shown = new Set(registry.environmentPages().map(({ environment }) => environment.path))
    return openEnvironments().filter((path) => shown.has(path) || chosen.has(path))
  }

  /** Fenster, deren Ordnerauswahl noch läuft, nach der Kennung ihrer Verbindung; `null` ohne Fenster. */
  const choosing = new Set<ConnectionId | null>()

  /** Je Fenster gibt es nur eine Ordnerauswahl, auch nach einem Doppelklick. */
  async function chooseEnvironment(origin: WindowConnection | null, keepOrigin = false): Promise<void> {
    const key = origin?.id ?? null
    if (choosing.has(key)) return
    choosing.add(key)
    try {
      const path = await dialog.chooseFolder(origin)
      if (path) await openEnvironment(path, origin, { keepOrigin })
    } finally {
      choosing.delete(key)
    }
  }

  /** Wie `chooseEnvironment`; das fragende Fenster bleibt offen (app-rahmen/29). */
  const chooseEnvironmentBeside = (origin: WindowConnection | null): Promise<void> => chooseEnvironment(origin, true)

  return {
    recentEnvironments,
    refreshMissing,
    forgetRecentEnvironment,
    restoreRecentEnvironment,
    dropForgotten,
    openRecentEnvironment,
    openRecentEnvironmentBeside,
    openEnvironment,
    openWithoutWindow,
    openEnvironments,
    chosenEnvironments,
    chooseEnvironment,
    chooseEnvironmentBeside
  }
}

/** Das Öffnen von Umgebungen, wie `createEnvironmentOpener` es anlegt. */
export type EnvironmentOpener = ReturnType<typeof createEnvironmentOpener>
