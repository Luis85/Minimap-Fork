/**
 * Eine Sandbox endgültig löschen (ADR 0048). Die Reihenfolge trägt die Sicherheit: prüfen, nach Fremdem sehen, Eigenes
 * beenden und danach noch einmal sehen, die Schlüssel der eigenen Daten berechnen, noch einmal prüfen, umbenennen,
 * löschen, eigene Daten entfernen. Bis zum Umbenennen bleibt alles, wie es ist; danach ist die Sandbox für den Nutzer
 * weg. Ohne Rückfrage zählt es nach dem Umbenennen noch einmal, erst dann kann niemand mehr hineinschreiben, und legt
 * Geändertes zurück.
 */
import type { AbsolutePath } from '../../shared/brands'
import type { DeletionRefusal, DeletionResult, NotDeleted } from '../../shared/sandbox/deletion'
import { SANDBOX_MARKER_PATH, withNotDeleted } from '../../shared/sandbox/marker'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { Logger } from '../ports/logger'
import type { SandboxFolders } from '../ports/sandbox-folders'
import type { SandboxChangesOf } from './changes'
import type { CheckedSandbox, SandboxGuard } from './guard'
import { isHeld, restore, setAside } from './move-pair'
import type { SandboxPlace } from './place'
import { createRemainders, discardBoth, type PlanData, type RemainderOptions, type RemainderReport } from './remainders'
import { untilAborted } from './until-aborted'
import type { SandboxUse, SandboxWorkers } from './workers'

interface DeletionParts {
  files: Pick<EnvironmentFiles, 'readText' | 'update'>
  folders: SandboxFolders
  place: SandboxPlace
  guard: SandboxGuard
  workers: Pick<SandboxWorkers, 'look'>
  changesOf: SandboxChangesOf
  planData: PlanData
  log: Pick<Logger, 'error'>
  now?: () => number
}

interface DeletionOptions {
  /** Löscht nur, wo nichts läuft und sicher nichts geändert ist; sonst `running` oder `changed`. Beendet nichts. */
  onlyUnchanged?: boolean
}

const refusal = <R extends DeletionRefusal>(reason: R) => ({ reason })

export function createSandboxDeletion({
  files,
  folders,
  place,
  guard,
  workers,
  changesOf,
  planData,
  log,
  now = Date.now
}: DeletionParts) {
  /** Ein zweiter Aufruf für dieselbe Sandbox bekommt das Ergebnis des ersten. */
  const running = new Map<string, { result: Promise<DeletionResult>; onlyUnchanged: boolean }>()

  const report = (what: string) => log.error('sandbox.delete', new Error(what))

  const failedWith =
    <T>(fallback: T) =>
    (error: unknown): T => {
      report(String(error))
      return fallback
    }

  const finishRemainders = createRemainders({ files, folders, place, guard, workers, planData, report })

  /** Unbekannt zählt als geändert, auch wenn die Zeit zum Zählen nicht reicht. */
  async function isUnchanged(signal: AbortSignal, ...where: Parameters<SandboxChangesOf>): Promise<boolean> {
    const changes = await untilAborted(changesOf(...where), signal, { reason: 'unknown' as const })
    return !('reason' in changes) && changes.total === 0
  }

  /** Ohne Rückfrage endet auch Eigenes nicht: Dort arbeitet der Nutzer gerade. */
  async function inUse(
    checked: CheckedSandbox,
    signal: AbortSignal
  ): Promise<'foreign-writer' | 'running' | undefined> {
    const { use } = await guard.look(checked, signal)
    if (use === 'free') return undefined
    return use === 'own' ? 'running' : 'foreign-writer'
  }

  /** Der letzte Schritt nach allen Prüfungen: umbenennen, löschen, eigene Daten entfernen. */
  async function discardNow(
    checked: CheckedSandbox,
    forget: () => Promise<boolean>,
    refuse: (reason: NotDeleted['reason']) => Promise<DeletionResult>,
    signal: AbortSignal,
    onlyUnchanged: boolean
  ): Promise<DeletionResult> {
    const aside = await setAside({ folders, report }, checked, signal)
    if ('reason' in aside) return refuse(isHeld(aside) ? 'busy' : 'failed')
    const moved = { path: aside.path, firstCommit: checked.firstCommit }
    if (onlyUnchanged && (aside.worktrees === 'left' || !(await isUnchanged(signal, checked.path, moved)))) {
      await restore({ folders, report }, checked, aside)
      return refusal('changed')
    }
    // Ab hier ist die Sandbox weg: Kein Fehler macht daraus noch ein gescheitertes Löschen.
    const discarded =
      aside.worktrees !== 'left' &&
      (await discardBoth({ folders, report }, aside.path, aside.worktrees, signal).catch(failedWith(false)))
    await forget().catch(failedWith(false))
    return { deleted: true, remainder: !discarded }
  }

  const note = (path: AbsolutePath, reason: NotDeleted['reason']) =>
    files.update(path, SANDBOX_MARKER_PATH, (text) => withNotDeleted(text, { reason, at: now() }))

  async function run(asked: AbsolutePath, signal: AbortSignal, onlyUnchanged: boolean): Promise<DeletionResult> {
    const checked = await guard.check(asked)
    if ('reason' in checked) return checked
    return guard.alone(checked.id, () => runAlone(asked, checked, signal, onlyUnchanged))
  }

  async function runAlone(
    asked: AbsolutePath,
    checked: CheckedSandbox,
    signal: AbortSignal,
    onlyUnchanged: boolean
  ): Promise<DeletionResult> {
    const refuse = async (reason: NotDeleted['reason']): Promise<DeletionResult> => {
      // Ohne Rückfrage abgebrochen, etwa weil der Nutzer sie gerade öffnet: Das ist kein gescheitertes Löschen.
      if (!(onlyUnchanged && signal.aborted)) await note(checked.path, reason)
      return refusal(reason)
    }
    const held = onlyUnchanged ? await inUse(checked, signal) : await guard.freed(checked, signal)
    if (held === 'running') return refusal(held)
    if (held) return refuse(held)
    const forget = await planData([checked.path, checked.worktrees])
    if (signal.aborted) return refuse('busy')
    const gone = await guard.recheck(asked, checked)
    if (gone) return gone === 'failed' ? refuse(gone) : refusal(gone)
    // So spät wie möglich: Bis hierher kann noch etwas entstanden sein.
    if (onlyUnchanged && !(await isUnchanged(signal, checked.path))) return refusal('changed')
    return discardNow(checked, forget, refuse, signal, onlyUnchanged)
  }

  function remove(
    path: AbsolutePath,
    signal: AbortSignal,
    { onlyUnchanged = false }: DeletionOptions = {}
  ): Promise<DeletionResult> {
    const known = running.get(path)
    // Mit Zustimmung gilt das Ergebnis eines stillen Löschens nur, wenn es gelang.
    if (known?.onlyUnchanged && !onlyUnchanged)
      return known.result.then((result) => ('reason' in result ? remove(path, signal) : result))
    if (known) return known.result
    const result = run(path, signal, onlyUnchanged)
      .catch(failedWith<DeletionResult>({ reason: 'failed' }))
      .finally(() => running.delete(path))
    running.set(path, { result, onlyUnchanged })
    return result
  }

  return {
    /**
     * Ob dort gerade etwas arbeitet: für „Bleibt“ und gesperrte Knöpfe. Ändert nichts. `not-sandbox` und
     * `outside-root` wie beim Löschen.
     */
    async use(path: AbsolutePath, signal: AbortSignal): Promise<{ use: SandboxUse } | { reason: DeletionRefusal }> {
      const checked = await guard.check(path)
      return 'reason' in checked ? checked : { use: (await guard.look(checked, signal)).use }
    },

    /**
     * Löscht die Sandbox samt `<Sandbox>.worktrees` und Minimaps Daten dazu, endgültig und ohne Rückfrage. Nie eine
     * Ausnahme. Wer das aufruft,
     * - hat den Nutzer gefragt, ob Änderungen in der Sandbox oder ihren Worktrees verloren gehen dürfen, oder gibt
     *   `onlyUnchanged` mit. Jedes Löschen ohne Rückfrage muss das: Zwischen einer Prüfung vorher und dem Umbenennen
     *   kann noch etwas entstehen;
     * - hat jedes Fenster der Sandbox geschlossen: Ein offenes hält Wächter und Terminals und ergibt `busy`;
     * - gibt mit `signal` die Frist vor (`AbortSignal.timeout`) und lässt danach noch Zeit für die eigenen Daten; beim
     *   Beenden der App also etwas weniger als die Frist des Schritts.
     *
     * Bei einem Grund liegt alles noch da, und die Markierung nennt ihn (`notDeleted`), außer bei `changed` und
     * `running` und nach einem Abbruch mit `onlyUnchanged`; ohne `onlyUnchanged` können eigene Sessions schon beendet
     * sein. Mit `remainder` räumt `finishRemainders` den Rest weg.
     */
    remove,

    /**
     * Sie bleibt beim Beenden, weil dort Fremdes arbeitet: Der nächste Start zeigt „Nicht gelöscht“ (Entscheidung 25).
     * Löscht nichts, auch nicht, wenn der fremde Schreiber inzwischen fertig ist.
     */
    async noteForeignWriter(path: AbsolutePath): Promise<void> {
      const checked = await guard.check(path)
      if ('reason' in checked) return
      await guard.alone(checked.id, () => note(checked.path, 'foreign-writer')).catch(failedWith(undefined))
    },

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
