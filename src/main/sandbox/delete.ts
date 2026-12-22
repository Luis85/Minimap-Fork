/**
 * Eine Sandbox endgültig löschen (ADR 0045). Die Reihenfolge trägt die Sicherheit: prüfen, nach Fremdem sehen, Eigenes
 * beenden, noch einmal sehen, die Schlüssel der eigenen Daten berechnen, noch einmal prüfen, umbenennen, löschen, eigene
 * Daten entfernen. Bis zum Umbenennen bleibt alles, wie es ist; danach ist die Sandbox für den Nutzer weg.
 */
import { basename, dirname, join } from 'node:path'
import { absolutePath, type AbsolutePath } from '../../shared/brands'
import type { DeletionRefusal, DeletionResult } from '../../shared/sandbox/deletion'
import { deletedFolderName, worktreesFolderName } from '../../shared/sandbox/folder-name'
import { SANDBOX_MARKER_PATH, withNotDeleted } from '../../shared/sandbox/marker'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { Logger } from '../ports/logger'
import type { SandboxFolders } from '../ports/sandbox-folders'
import { linkedWorktrees } from './linked-worktrees'
import type { SandboxPlace } from './place'
import { createRemainders, discardBoth, type RemainderOptions, type RemainderReport } from './remainders'
import type { Sandboxes } from './sandboxes'
import type { SandboxUse, SandboxWorkers } from './workers'

interface DeletionParts {
  files: Pick<EnvironmentFiles, 'readText' | 'update'>
  folders: SandboxFolders
  place: SandboxPlace
  markerOf: Sandboxes['markerOf']
  workers: SandboxWorkers
  /**
   * Minimaps eigene Daten zu diesen Ordnern. Berechnet jetzt, solange es die Ordner gibt, was zu ihnen gehört;
   * entfernt es erst mit dem Aufruf des Ergebnisses. Wirft nicht.
   */
  planData(folders: readonly AbsolutePath[]): Promise<() => Promise<void>>
  log: Pick<Logger, 'error'>
  now?: () => number
}

/** Eine geprüfte Sandbox. */
interface Checked {
  id: string
  root: AbsolutePath
  path: AbsolutePath
  /** Der Ordner ihrer Worktrees; es muss ihn nicht geben. */
  worktrees: AbsolutePath
}

const refusal = (reason: DeletionRefusal) => ({ reason })
/** Windows meldet einen Ordner, den ein Programm hält, als gesperrt oder verweigert. */
const moveRefusal = (reason: string) => refusal(reason === 'locked' || reason === 'denied' ? 'busy' : 'failed')

export function createSandboxDeletion({
  files,
  folders,
  place,
  markerOf,
  workers,
  planData,
  log,
  now = Date.now
}: DeletionParts) {
  /** Ein zweiter Aufruf für dieselbe Sandbox bekommt das Ergebnis des ersten. */
  const running = new Map<string, Promise<DeletionResult>>()

  const report = (what: string) => log.error('sandbox.delete', new Error(what))

  const failedWith =
    <T>(fallback: T) =>
    (error: unknown): T => {
      report(String(error))
      return fallback
    }

  const finishRemainders = createRemainders({ files, folders, place, workers, planData, report })

  async function check(asked: AbsolutePath): Promise<Checked | { reason: DeletionRefusal }> {
    const [root, path] = await Promise.all([folders.resolve(place.root), folders.resolve(asked)])
    if (root === undefined || path === undefined || dirname(path) !== root) return refusal('outside-root')
    // Ein Verweis auf eine echte Sandbox ist keine: Gelöscht würde sonst ein Ordner, den niemand genannt hat.
    if ((await folders.kind(absolutePath(dirname(asked)), basename(asked))) !== 'folder') return refusal('not-sandbox')
    const marker = await markerOf(path)
    if (!marker) return refusal('not-sandbox')
    const worktrees = absolutePath(join(root, worktreesFolderName(basename(path))))
    return { id: marker.id, root, path, worktrees }
  }

  /** Eine Session zählt in der Sandbox, im Ordner ihrer Worktrees und in jedem Worktree, den Git verzeichnet. */
  async function look({ path, worktrees }: Checked, signal: AbortSignal) {
    const linked = await linkedWorktrees(files, folders, path)
    const reach = [path, worktrees, ...(linked ?? [])]
    // Ohne lesbares Verzeichnis könnte in einem unbekannten Worktree jemand arbeiten.
    return { reach, use: linked ? await workers.look(reach, signal) : ('foreign' as const) }
  }

  /** Beendet Eigenes; der Grund, wenn danach noch etwas läuft oder Fremdes da ist. */
  async function freed(checked: Checked, signal: AbortSignal): Promise<DeletionRefusal | undefined> {
    const before = await look(checked, signal)
    if (before.use === 'foreign') return 'foreign-writer'
    const ended = before.use === 'free' || (await workers.end(before.reach, signal))
    // Reicht die Zeit nicht mehr zum Nachsehen, lag es am Beenden, nicht an Fremdem.
    if (signal.aborted) return 'busy'
    const { use: after } = await look(checked, signal)
    if (after === 'foreign') return signal.aborted ? 'busy' : 'foreign-writer'
    return ended && after === 'free' ? undefined : 'busy'
  }

  /** Beide Ordner bekommen ihren Namen zum Löschen, oder keiner. */
  async function setAside({ id, root, path, worktrees }: Checked, signal: AbortSignal) {
    const moved = await folders.move(path, root, deletedFolderName(id), signal)
    if ('reason' in moved) return moveRefusal(moved.reason)
    const name = basename(worktrees)
    if ((await folders.kind(root, name)) === 'missing') return { sandbox: moved.path, worktrees: undefined }
    const beside = await folders.move(worktrees, root, worktreesFolderName(deletedFolderName(id)), signal)
    if (!('reason' in beside)) return { sandbox: moved.path, worktrees: beside.path }
    const back = await folders.move(moved.path, root, basename(path))
    if (!('reason' in back)) return moveRefusal(beside.reason)
    // Zurück ging es nicht: Die Sandbox ist weg, ihre Worktrees räumt `finishRemainders` nach.
    report(`${worktrees}: ${beside.reason}, zurück: ${back.reason}`)
    return { sandbox: moved.path, worktrees: 'left' as const }
  }

  async function run(asked: AbsolutePath, signal: AbortSignal): Promise<DeletionResult> {
    const checked = await check(asked)
    if ('reason' in checked) return checked
    const refuse = async (reason: DeletionRefusal): Promise<DeletionResult> => {
      await files.update(checked.path, SANDBOX_MARKER_PATH, (text) => withNotDeleted(text, { reason, at: now() }))
      return refusal(reason)
    }
    const held = await freed(checked, signal)
    if (held) return refuse(held)
    const forget = await planData([checked.path, checked.worktrees])
    if (signal.aborted) return refuse('busy')
    const again = await check(asked)
    if ('reason' in again) return again
    if (again.path !== checked.path) return refuse('failed')
    const aside = await setAside(checked, signal)
    if ('reason' in aside) return refuse(aside.reason)
    // Ab hier ist die Sandbox weg: Kein Fehler macht daraus noch ein gescheitertes Löschen.
    const gone =
      aside.worktrees !== 'left' &&
      (await discardBoth({ folders, report }, aside.sandbox, aside.worktrees, signal).catch(failedWith(false)))
    await forget().catch(failedWith(undefined))
    return { deleted: true, remainder: !gone }
  }

  return {
    /**
     * Ob dort gerade etwas arbeitet: für „Bleibt“ und gesperrte Knöpfe. Ändert nichts. `not-sandbox` und
     * `outside-root` wie beim Löschen.
     */
    async use(path: AbsolutePath, signal: AbortSignal): Promise<{ use: SandboxUse } | { reason: DeletionRefusal }> {
      const checked = await check(path)
      return 'reason' in checked ? checked : { use: (await look(checked, signal)).use }
    },

    /**
     * Löscht die Sandbox samt `<Sandbox>.worktrees` und Minimaps Daten dazu, endgültig und ohne Rückfrage. Nie eine
     * Ausnahme. Wer das aufruft,
     * - hat vorher geprüft oder gefragt, ob Änderungen in der Sandbox oder ihren Worktrees verloren gehen dürfen;
     *   hier prüft das niemand;
     * - hat jedes Fenster der Sandbox geschlossen: Ein offenes hält Wächter und Terminals und ergibt `busy`;
     * - gibt mit `signal` die Frist vor (`AbortSignal.timeout`) und lässt danach noch Zeit für die eigenen Daten; beim
     *   Beenden der App also etwas weniger als die Frist des Schritts.
     *
     * Bei einem Grund liegt alles noch da, und die Markierung nennt ihn (`notDeleted`); eigene Sessions können schon
     * beendet sein. Mit `remainder` räumt `finishRemainders` den Rest weg.
     */
    remove(path: AbsolutePath, signal: AbortSignal): Promise<DeletionResult> {
      const known = running.get(path)
      if (known) return known
      const result = run(path, signal)
        .catch(failedWith<DeletionResult>({ reason: 'failed' }))
        .finally(() => running.delete(path))
      running.set(path, result)
      return result
    },

    /**
     * Minimaps eigene Daten zu einer Sandbox und ihren Worktrees, für „Behalten“: `planData`, solange sie noch an
     * ihrem Ort liegt, und das Ergebnis erst nach dem Umzug aufrufen. Der Aufrufer weiß, dass es eine Sandbox ist.
     */
    planData: (sandbox: AbsolutePath): Promise<() => Promise<void>> =>
      planData([sandbox, absolutePath(join(dirname(sandbox), worktreesFolderName(basename(sandbox))))]),

    /**
     * Räumt auf, was früheres Löschen übrig ließ (`.loeschen-<Kennung>`), samt Daten. Ein Ordner ohne passende
     * Markierung bleibt. Reste des Anlegens (`.anlegen-<Kennung>`) gehen nur, wenn `staging` für ihre Kennung `true`
     * sagt: Ob eine laufende Instanz den Ordner gerade füllt, ist hier nicht zu sehen, das muss der Aufrufer
     * ausschließen (Sperre je Instanz). Dasselbe gilt für ein Löschen, das in einer anderen Instanz noch läuft.
     */
    finishRemainders: (options: RemainderOptions): Promise<RemainderReport> =>
      finishRemainders(options).catch(failedWith<RemainderReport>({ finished: [], remaining: [] }))
  }
}

export type SandboxDeletion = ReturnType<typeof createSandboxDeletion>
