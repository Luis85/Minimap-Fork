/**
 * Wie lange die Seiten der Agenten bleiben (remote-control/256): die Wahl des Nutzers, die Rückfrage vor einer Frist, die
 * sofort etwas löschte, und das Aufräumen. Mit einer Seite gehen ihre Dateien.
 */
import type { InteractionId } from '../../shared/interactions/ids'
import type { PageRetention } from '../../shared/interactions/retention'
import type { InteractionPackages, PackageDrafts } from '../ports/interaction-packages'
import type { PageKeeping, SessionLives } from '../ports/interaction-store'
import type { Logger } from '../ports/logger'
import type { StoredController } from './stored-controller'

/** Öfter läuft keine Frist ab, die in Tagen zählt. */
const TIDY_MS = 6 * 60 * 60_000

/** Die Einstellung, wie dieser Teil sie braucht. */
export interface RetentionSetting {
  get(): PageRetention
  set(value: PageRetention): void
  /** Kam der Wert beim Start lesbar aus der Datei (oder fehlte er)? */
  wasRead(): boolean
  /** Steht der Wert in der Datei? */
  isSaved(): boolean
}

/** `confirm`: So viele Seiten gingen sofort verloren; erst mit dieser Anzahl bestätigt gilt die Wahl. */
type RetentionAnswer = { value: PageRetention } | { reason: 'confirm'; count: number } | { reason: 'unsaved' }

/** Die Wahl, wie der Speicher sie liest; unlesbar heißt: nichts fällt nach Frist weg. */
export function pageKeeping(setting: RetentionSetting, lives: SessionLives, isDeleted?: SessionLives) {
  /** Eine Wahl in diesem Lauf ersetzt den Wert, der sich beim Start nicht lesen ließ. */
  let chosen = false
  let removed: (ids: readonly InteractionId[]) => void = () => undefined
  const retention = (): PageRetention | undefined => (chosen || setting.wasRead() ? setting.get() : undefined)
  const keeping: PageKeeping = { lives, ...(isDeleted && { isDeleted }), retention, removed: (ids) => removed(ids) }
  return {
    keeping,
    retention,
    choose(value: PageRetention): void {
      setting.set(value)
      chosen = true
    },
    onRemoved: (listener: typeof removed) => void (removed = listener)
  }
}

export function createPageRetention({
  controller,
  setting,
  keeping,
  packages,
  log
}: {
  controller: Pick<StoredController, 'tidy' | 'countOutlived' | 'reload'>
  setting: RetentionSetting
  keeping: ReturnType<typeof pageKeeping>
  packages?: Pick<InteractionPackages & PackageDrafts, 'forget'> | undefined
  log: Pick<Logger, 'error' | 'info'>
}) {
  keeping.onRemoved((ids) => {
    log.info('interactions.outlived', { count: ids.length })
    for (const id of ids)
      void packages?.forget(id).catch((error: unknown) => log.error('Dateien einer Seite löschen', error))
    // Der Speicher meldet mitten in seinem Schreibschritt: Das Buch liest erst danach neu.
    queueMicrotask(() => controller.reload())
  })
  function tidy(): void {
    const refused = controller.tidy()
    if (refused) log.error('interactions.tidy', refused.reason)
  }
  // Erst nach dem Start: Das Aufräumen liest die ganze Datei.
  const first = setTimeout(tidy, 60_000)
  const timer = setInterval(tidy, TIDY_MS)
  first.unref?.()
  timer.unref?.()
  return {
    current: keeping.retention,
    /** Eine Session wurde gelöscht: Was auf sie wartet, geht jetzt. */
    tidy,
    /** `confirmed`: die Anzahl, der der Nutzer zugestimmt hat. Sind es inzwischen mehr, fragt es wieder. */
    choose(value: PageRetention, confirmed = 0): RetentionAnswer {
      const count = controller.countOutlived(value)
      if (typeof count !== 'number') return { reason: 'unsaved' }
      if (count > confirmed) return { reason: 'confirm', count }
      const before = setting.get()
      keeping.choose(value)
      if (!setting.isSaved()) {
        setting.set(before)
        return { reason: 'unsaved' }
      }
      tidy()
      return { value }
    },
    dispose(): void {
      clearTimeout(first)
      clearInterval(timer)
    }
  }
}
export type PageRetentionControl = ReturnType<typeof createPageRetention>
