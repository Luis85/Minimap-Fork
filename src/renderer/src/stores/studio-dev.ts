import { defineStore } from 'pinia'
import { reactive } from 'vue'
import type { SessionId } from '../../../shared/brands'
import type { DEV_SHOWN } from '../../../shared/contract/studio-dev'
import type { PrototypeSource } from '../../../shared/studio/source'
import type { DevTargetProblem } from '../../../shared/studio/dev-browser'
import type { ResultWay } from '../../../shared/studio/handoff'
import { api } from '../app/api'
import { followOnce } from '../composables/use-followers'
import { reportError } from '../errors/report-error'
import { m } from '../composables/use-i18n'
import { useBrowserTabsStore } from './browser-tabs'
import { NOTICE_TTL, useNoticesStore } from './notices'
import { useStudioStore } from './studio'

type Shown = (typeof DEV_SHOWN)[number]

/**
 * Der Dev-Browser aus der Session in diesem Fenster (agent-driven-interactions/61): Bittet der Hauptprozess für
 * einen Agenten, den Prototyp seiner Bindung zu zeigen, öffnet das Studio ihn oder holt den Tab zurück, der ihn
 * schon zeigt. Ein offener Entwurf im Studio verdrängt nichts: keine Rückfrage, kein Wechsel, Antwort `draft-open`.
 * Gespräch, Composer mit Anhängen und Leseposition der Session gehören anderen Stores und bleiben, wie sie sind.
 * Der Einstieg des Nutzers (`openFor`) fragt das Ziel im Hauptprozess, aus demselben Register.
 */
export const useStudioDevStore = defineStore('studio-dev', () => {
  /** Je Session, ob ihr Agent das Werkzeug hat, wie der letzte Einstieg es erfuhr. */
  const via = reactive(new Map<SessionId, ResultWay>())

  async function show(prototypeId: string, source: PrototypeSource): Promise<Shown> {
    const tabs = useBrowserTabsStore()
    // Erst die gesicherten Tabs samt Entwurf: Ein Entwurf, der erst beim Laden kommt, löst sonst eine Rückfrage aus.
    await tabs.restore()
    if (tabs.draft) return 'draft-open'
    const opened = await tabs.openTab(source, { prototypeId })
    if (opened && 'reason' in opened) return opened.reason === 'busy' ? 'draft-open' : 'failed'
    // Der Reiter „Studio“ mit dem Prototyp gewählt; die Quelle ist schon offen.
    useStudioStore().reveal(prototypeId, null)
    return 'shown'
  }

  /** „Dev-Browser öffnen“ im Kopf einer Terminal-Session oder im Interaktionsrahmen; ein Grund, wenn nicht. */
  async function openFor(session: SessionId): Promise<DevTargetProblem | undefined> {
    const target = await api.studioDev.target({ session })
    if ('reason' in target) {
      const words = m().studioDev
      useNoticesStore().show({
        kind: 'window',
        tone: 'error',
        text: words.failed,
        detail: words.reasons[target.reason],
        ttl: NOTICE_TTL.window
      })
      return target.reason
    }
    via.set(session, target.via)
    useStudioStore().reveal(target.prototypeId, target.source)
    return undefined
  }

  const follow = followOnce(() => [
    api.studioDev.onShow(({ view, prototypeId, source }) => {
      void show(prototypeId, source)
        .catch((error: unknown): Shown => {
          reportError('Dev-Browser zeigen', error)
          return 'failed'
        })
        .then((outcome) => api.studioDev.shown({ view, outcome }))
        .catch((error: unknown) => reportError('Dev-Browser melden', error))
    })
  ])

  return { via, show, openFor, follow }
})
