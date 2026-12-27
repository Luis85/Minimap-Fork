/**
 * Hält die offene Vorschau aktuell. Die App sieht regelmäßig nach dieser einen
 * Datei. Anders als ein Wächter merkt sie so auch, wenn die Datei ersetzt wird,
 * ihr Ordner verschwindet und wiederkommt oder ein Verweis woanders hinzeigt.
 *
 * Bewusst nicht über den Port `FileWatcher` (performance/01): Der folgt einem
 * Verweis auf dem Weg zur Datei nicht, solange sich an ihr nichts tut, und
 * die Vorschau muss ohnehin das eigene Schreiben der App abwarten. Der
 * Zeitgeber läuft nur, solange eine Vorschau offen ist (höchstens zwei je
 * Fenster), und fragt je Durchgang nur den Stand dieser einen Datei ab;
 * solange sie sich nicht ändert, seltener (`poll`, architecture/91).
 */
import type { AbsolutePath, EntryPath } from '../../shared/brands'
import type { Connection } from '../ports/connection'
import { preview as contract } from '../../shared/contract/preview'
import { publish } from '../page/publish'
import { isMarkdownName, isHtmlFile, type FilePreview, type PreviewUpdate } from '../../shared/explorer'
import { framed } from '../../shared/preview-frame'
import type { PaneId } from '../../shared/pane'
import { timeOperation } from '../../shared/util/timing'
import { previewImages, readPreview, type PreviewRead } from './preview'
import type { ImageResources } from '../page/image-resources'
import { renamedMarkdown, renameIdentity } from './renamed-markdown'
import type { PreviewTickets, TicketTarget } from './preview-tickets'
import { poll } from '../../shared/util/follow'
import type { Logger } from '../ports/logger'
import type { Disposable } from '../ports/disposable'
import { WindowPart, type ScopeOf } from '../page/connection-scope'
import type { EntryStat, EnvironmentFiles, WrittenFile } from '../ports/environment-files'

/** So oft sieht die App nach der Datei, solange sich etwas ändert. */
const CHECK_MS = 500
const RETRY_IDLE_MS = 60_000

/**
 * Ändert sich, sobald sich ändert, was die Vorschau zeigt: der Stand der Datei
 * (`EntryStat.stamp`), sonst der Grund, warum es keinen gibt (fehlt, nach außen).
 */
export async function stateOf(
  files: EnvironmentFiles,
  environmentPath: AbsolutePath,
  entry: EntryPath
): Promise<string> {
  const found = await files.stat(environmentPath, entry)
  return 'reason' in found ? found.reason : found.stamp
}

interface PreviewCheck {
  state: string
  stamp: number
  kind?: EntryStat['kind']
  identity?: string
  writable?: boolean
  recovered?: PreviewRead
  search?: { movedTo: EntryPath | undefined }
}

const sameCheck = (a: PreviewCheck, b: PreviewCheck) =>
  a.state === b.state && a.kind === b.kind && a.identity === b.identity && a.writable === b.writable
const missing = (check: PreviewCheck) => check.identity === undefined && check.state === 'missing'
/** Ein vorhandener Dateistand und ein beim Lesen fehlender Pfad widersprechen sich auch nach mehreren Versuchen. */
function needsRead(check: PreviewCheck, preview: PreviewRead): boolean {
  return (
    preview.kind === 'unavailable' &&
    (preview.reason === 'unreadable' || (preview.reason === 'missing' && check.kind === 'file'))
  )
}

/**
 * Auch ohne neuen Stempel kann eine Lesesperre enden. Beim normalen Nachsehen
 * nach 500 ms, dann nach 1 s, 2 s usw. erneut lesen, später einmal je Minute.
 * Bleibt der Fehler, ist das für den Zeitgeber keine Änderung.
 */
function retryLater(
  check: PreviewCheck,
  probe: () => Promise<Pick<PreviewCheck, 'recovered' | 'search'> | undefined>,
  confirmed = false
) {
  let delay = confirmed ? RETRY_IDLE_MS : CHECK_MS
  let due = performance.now() + delay
  return async (next: PreviewCheck): Promise<PreviewCheck | undefined> => {
    if (!sameCheck(check, next)) return next
    if (performance.now() < due) return undefined
    const result = await probe()
    if (result) return { ...next, ...result }
    delay = Math.min(delay * 2, RETRY_IDLE_MS)
    due = performance.now() + delay
    return undefined
  }
}

/** Vor der Suche nach dem neuen Namen wurde das Fehlen beim Lesen schon bestätigt.
 * Dann genügt der Ruheabstand. Ein geänderter Stand gilt in beiden Fällen sofort. */
function retryRead(check: PreviewCheck, read: () => Promise<PreviewRead>, confirmed: boolean) {
  return retryLater(
    check,
    async () => {
      const recovered = await read()
      return needsRead(check, recovered) ? undefined : { recovered }
    },
    confirmed
  )
}

/** Kennung und Fassung der zuletzt gelesenen Markdown-Datei. */
interface LastText {
  identity: string
  hash: string
}

function nextText(previous: LastText | undefined, check: PreviewCheck, preview: PreviewRead) {
  const { identity } = check
  if (preview.kind === 'text') {
    if (identity !== undefined) return { identity, hash: preview.hash }
    return !preview.truncated && previous?.hash === preview.hash ? previous : undefined
  }
  if (identity !== undefined && identity !== previous?.identity) return undefined
  if (preview.kind !== 'unavailable' || preview.reason === 'outside') return undefined
  return missing(check) ? undefined : previous
}

async function checkedPreview(check: PreviewCheck, read: () => Promise<PreviewRead>): Promise<PreviewRead> {
  // Fehlt der Pfad bereits, kann ein zweiter Zugriff gerade beim Löschen
  // widersprechen. Die Wiederanlage bemerkt der nächste Blick.
  if (check.search || missing(check)) return { kind: 'unavailable', reason: 'missing' }
  if (!check.recovered) return read()
  // Der Zeitgeber behält nur den Stand, keinen möglicherweise langen Text.
  const preview = check.recovered
  delete check.recovered
  return preview
}

function toShow(
  check: PreviewCheck,
  preview: PreviewRead,
  markdown: boolean,
  movedTo?: EntryPath
): PreviewRead | undefined {
  // Ohne eindeutiges Ziel gilt das schon gemeldete Fehlen unverändert.
  if (check.search && !movedTo) return undefined
  if (preview.kind === 'text' && markdown && check.writable !== true) return { ...preview, readOnly: true }
  return movedTo && preview.kind === 'unavailable' ? { ...preview, movedTo } : preview
}

/** Der Editor hat den Inhalt ersetzt. Die Kennung davor kann inzwischen zu einer Sicherung gehören. */
type Written = (file: WrittenFile | undefined, hash: string) => void

/**
 * Meldet den Inhalt und danach jede Änderung. Gibt eine Funktion zum Beenden
 * zurück. Nachgesehen wird mit `poll`: alle `checkMs`, und seltener, solange
 * sich nichts ändert (architecture/91).
 */
export function watchPreview(
  files: EnvironmentFiles,
  environmentPath: AbsolutePath,
  entry: EntryPath,
  show: (preview: PreviewRead) => void,
  log: Pick<Logger, 'error'>,
  checkMs = CHECK_MS,
  lastText?: LastText
): (() => void) & { written: Written; last(): LastText | undefined } {
  let previous = lastText
  let unreadable = false
  let justWritten = false
  let retryingRename = false
  let retry: ReturnType<typeof retryLater> | undefined
  const markdown = isMarkdownName(entry)
  const read = () => timeOperation('explorer.preview', () => readPreview(files, environmentPath, entry))

  // Nach ausgefallenem stat kann beim Nachsehen schon eine andere Datei am
  // Pfad liegen. Eine neue Zuordnung nur nach einmaligem Textvergleich übernehmen.
  async function identify(check: PreviewCheck, preview: PreviewRead, live: () => boolean) {
    const known = nextText(previous, check, preview)
    if (!markdown || check.identity !== undefined || preview.kind !== 'text' || preview.truncated) return known
    const confirmed = await files.stat(environmentPath, entry)
    if ('reason' in confirmed || !live()) return known
    const identity = renameIdentity(confirmed)
    if (known?.identity === identity) return known
    const again = await read()
    return again.kind === 'text' && !again.truncated && again.hash === preview.hash
      ? { identity, hash: preview.hash }
      : known
  }

  const written: Written = (file, hash) => {
    previous = file ? { identity: renameIdentity(file), hash } : undefined
    retry = undefined
    retryingRename = false
    justWritten = true
  }

  function publishChange(update: PreviewRead) {
    const failed = update.kind === 'unavailable' && update.reason === 'unreadable'
    if (!failed || !unreadable) show(update)
    unreadable = failed
  }

  function accept(
    check: PreviewCheck,
    preview: PreviewRead,
    identity: LastText | undefined,
    search: (() => ReturnType<typeof renamedMarkdown>) | undefined,
    result: PreviewCheck['search']
  ) {
    justWritten = false
    if (search && !result) {
      retry = retryLater(check, async () => {
        const found = await search()
        return found && { search: found }
      })
    } else {
      retry = needsRead(check, preview) ? retryRead(check, read, !!search) : undefined
      if (!result?.movedTo) previous = identity
    }
    const update = toShow(check, preview, markdown, result?.movedTo)
    if (update) publishChange(update)
  }

  async function checkFile(stamp: number): Promise<PreviewCheck> {
    const found = await files.stat(environmentPath, entry)
    return 'reason' in found
      ? { state: found.reason, stamp }
      : { state: found.stamp, stamp, kind: found.kind, identity: renameIdentity(found), writable: found.writable }
  }

  // Auch bei neuem Stempel kann der Pfad während des Nachlesens den Besitzer wechseln.
  // Nur eine bestätigte Kennung und Schreibfreigabe gehören zum gelesenen Text. Nach
  // einem zweiten Wechsel warten wir auf den nächsten Blick.
  async function confirmed(next: PreviewCheck) {
    for (let attempt = 0; attempt < 2; attempt++) {
      // Auch aus einem eben gesehenen Ordner kann vor dem Lesen eine Datei werden.
      if (!markdown || next.identity === undefined) return next
      next.recovered ??= await read()
      if (next.recovered.kind !== 'text') return next
      const current = await checkFile(next.stamp)
      if (sameCheck(next, current)) {
        // Der alte Pfad hat wieder bestätigten Inhalt. Die Suche nach einem
        // anderen Namen darf diesen neueren Stand nicht mehr überdecken.
        delete next.search
        return next
      }
      next = current
    }
    return undefined
  }

  // Der zweite Blick kann bereits zu einer anderen Datei gehören. Für den nächsten Vergleich
  // behält poll nur die tatsächlich übernommene Fassung, auch nach einem eigenen Schreiben.
  const poller = poll<{ file: PreviewCheck }>({
    // Ein eigenes Schreiben vor oder während des Lesens macht den Versuch ungültig.
    async look() {
      const { busy, stamp } = files.writing(environmentPath)
      if (busy) return undefined
      const check = await checkFile(stamp)
      const file = retry ? await retry(check) : check
      return file && { file }
    },
    same: ({ file: last }, { file: next }) => !justWritten && !next.recovered && !next.search && sameCheck(last, next),
    async apply(seen, live) {
      const check = await confirmed(seen.file)
      if (!check || !live()) return false
      seen.file = check
      const { stamp } = check
      const preview = await checkedPreview(check, read)
      const lost = markdown && preview.kind === 'unavailable' && preview.reason === 'missing' && previous
      // Bei einer Umbenennung zwischen stat und Lesen oder einem misslungenen
      // stat den Stand einmal neu prüfen, bevor die Dateikennung verbraucht ist.
      if (lost && !check.search && !missing(check) && !retryingRename) {
        retryingRename = true
        return false
      }
      retryingRename = false
      const search = lost ? () => renamedMarkdown(files, environmentPath, entry, lost.identity) : undefined
      const result = check.search ?? (await search?.())
      const identity = await identify(check, preview, live)
      const writing = files.writing(environmentPath)
      if (writing.busy || writing.stamp !== stamp) return false
      if (live()) accept(check, preview, identity, search, result)
      return true
    },
    ms: checkMs,
    failed: (error) => log.error(`Vorschau von ${entry}`, error)
  })
  function close() {
    retry = undefined
    poller.close()
  }
  return Object.assign(close, { written, last: () => previous })
}

/**
 * Gibt Updates einer HTML-Datei mit Adresse weiter; alle anderen unverändert
 * und ohne Ticket. Ein Ticket gilt für die ganze Zeit, die dieses Feld diese
 * Datei zeigt; die Version steigt mit jedem Update (`nextUrl`), damit der
 * Rahmen neu lädt.
 */
export function framedUpdates(
  tickets: Pick<PreviewTickets, 'issueTicket'>,
  target: TicketTarget,
  show: (preview: FilePreview) => void
): { show(preview: FilePreview): void; dispose(): void } {
  if (!isHtmlFile(target.entry)) return { show, dispose: () => undefined }
  const issued = tickets.issueTicket(target)
  return {
    show: (preview) => show(framed(preview, issued.nextUrl())),
    dispose: () => issued.dispose()
  }
}

/** Was ein Feld zeigt: den Eintrag, den Ordner, aus dem er kommt, und wie seine Vorschau endet. */
interface ShownPreview {
  root: AbsolutePath
  entry: EntryPath
  /** Als Fassung eines Tickets eingerichtet (`board.show-ticket-copy`), nicht als Datei eines Worktrees. */
  ticketCopy: boolean
  written: Written
  close(): LastText | undefined
}

/**
 * Je Fenster und Feld (Slot) läuft höchstens ein Wächter. Er endet, wenn die
 * Oberfläche das Feld ohne Datei meldet (das Feld schließt oder zeigt anderes),
 * spätestens mit dem Fenster.
 */
class PreviewsOfWindow implements Disposable {
  readonly slots = new Map<PaneId, ShownPreview>()
  /** Je Feld die Zahl seiner Meldungen; `begin` erkennt daran eine überholte Anfrage. */
  readonly turns = new Map<PaneId, number>()

  dispose(): void {
    for (const { close } of this.slots.values()) close()
    this.slots.clear()
    this.turns.clear()
  }
}

/** Was die Vorschau braucht: woher sie liest, wie sie das Fenster der Seite findet und wohin Fehler gehen. */
interface PreviewWatchParts {
  files: EnvironmentFiles
  images: ImageResources
  scopeOf: ScopeOf
  log: Pick<Logger, 'error'>
  /** Dieselben Tickets, die das Schema `minimap-preview:` einlöst. */
  tickets: Pick<PreviewTickets, 'issueTicket'>
}

/** Die Vorschau je Fenster: Der Zusammenbau baut das einmal, so teilen zwei Zusammenbauten keinen Teil (architecture/99). */
export function createPreviewWatch({ files, images, scopeOf, log, tickets }: PreviewWatchParts) {
  const previews = new WindowPart<PreviewsOfWindow>()

  /**
   * Ab jetzt zeigt dieses Feld des Fensters die Vorschau der Datei, ohne `entry`
   * keine: Dann endet sein Wächter, etwa weil das Feld schließt. Ihr Inhalt kommt
   * sofort, danach bei jeder Änderung. Den Slot hat der Vertrag geprüft (`paneId`).
   */
  function showPreview(
    environmentPath: AbsolutePath,
    slot: PaneId,
    entry: EntryPath | undefined,
    contents: Connection,
    ticketCopy = false
  ): void {
    const { slots } = nextTurn(contents, slot).window
    const old = slots.get(slot)
    const last = old?.close()
    slots.delete(slot)
    if (entry === undefined) return
    // Beim Nachlesen desselben Felds kann die gerade bestätigte Datei inzwischen umbenannt sein.
    const same = old?.root === environmentPath && old.entry === entry && old.ticketCopy === ticketCopy
    slots.set(slot, watched(environmentPath, slot, entry, contents, ticketCopy, same ? last : undefined))
  }

  /** Beginnt den Wächter eines Felds. */
  function watched(
    environmentPath: AbsolutePath,
    slot: PaneId,
    entry: EntryPath,
    contents: Connection,
    ticketCopy: boolean,
    last: LastText | undefined
  ): ShownPreview {
    const updates = framedUpdates(tickets, { environmentPath, slot, entry }, (preview) => {
      const update: PreviewUpdate = { slot, path: entry, preview }
      publish(contents, contract.update, update)
    })
    const shown = previewImages(images.forPage(contents), environmentPath)
    const stop = watchPreview(
      files,
      environmentPath,
      entry,
      (read) => updates.show(shown.show(entry, entry, read)),
      log,
      CHECK_MS,
      last
    )
    // Mit dem Wächter endet auch das Ticket: beim Wechsel der Datei, mit dem Feld und mit dem Fenster.
    return {
      root: environmentPath,
      entry,
      ticketCopy,
      written: stop.written,
      close: () => {
        stop()
        shown.dispose()
        updates.dispose()
        return stop.last()
      }
    }
  }

  /**
   * Liest neu, was dieses Feld zeigt, und meldet es noch einmal. Zählt nicht als Meldung des Feldes: Was das Fenster gerade
   * selbst sucht (`begin`), gilt danach weiter.
   */
  function showAgain(contents: Connection, slot: PaneId): void {
    const slots = previews.find(scopeOf(contents))?.slots
    const shown = slots?.get(slot)
    if (!slots || !shown) return
    const last = shown.close()
    slots.set(slot, watched(shown.root, slot, shown.entry, contents, shown.ticketCopy, last))
  }

  /** Welche Datei die Vorschau dieses Feldes gerade zeigt und aus welchem Ordner. */
  function shownIn(
    contents: Connection,
    slot: PaneId
  ): Pick<ShownPreview, 'root' | 'entry' | 'ticketCopy'> | undefined {
    return previews.find(scopeOf(contents))?.slots.get(slot)
  }

  /** Zählt eine Meldung des Feldes; gibt den Bereich des Fensters und die neue Zahl. */
  function nextTurn(contents: Connection, slot: PaneId): { window: PreviewsOfWindow; turn: number } {
    const window = previews.of(scopeOf(contents), () => new PreviewsOfWindow())
    const turn = (window.turns.get(slot) ?? 0) + 1
    window.turns.set(slot, turn)
    return { window, turn }
  }

  /**
   * Eine Anfrage, die erst sucht und dann `showPreview` ruft (die Worktree-Kopie
   * eines Tickets, worktree-management/23). Die Funktion sagt nach dem Warten, ob
   * die Anfrage noch gilt: Hat das Feld inzwischen anderes gemeldet (geschlossen,
   * andere Datei, eine neuere Anfrage), startet sie keinen Wächter mehr.
   */
  function begin(contents: Connection, slot: PaneId): () => boolean {
    const { window, turn } = nextTurn(contents, slot)
    return () => window.turns.get(slot) === turn
  }

  /** Eine Sicherung gilt für alle offenen Vorschauen derselben Datei in dieser Umgebung. */
  function written(root: AbsolutePath, entry: EntryPath, file: WrittenFile | undefined, hash: string) {
    for (const { slots } of previews.all()) {
      for (const active of slots.values()) {
        if (active.root === root && active.entry === entry) active.written(file, hash)
      }
    }
  }

  return { showPreview, showAgain, begin, shownIn, written }
}

export type PreviewWatch = ReturnType<typeof createPreviewWatch>
