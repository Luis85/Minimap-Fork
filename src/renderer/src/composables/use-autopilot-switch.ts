/**
 * Der Schalter „Autopilot“ neben Feature-Zeile und Epic-Karte (workflow-board/62,
 * Q116): sein Zustand und das Schalten. Am Epic ist er an, wenn alle seine
 * Features (ohne eingestellte) ihn an haben; bei einigen steht „n/m“ daneben,
 * und ein Klick schaltet alle an. Scheitert das Schreiben, nennt ein Hinweis den
 * Grund, und der Schalter zeigt wieder den gespeicherten Stand.
 */
import type { Feature } from '../../../shared/workflow/model'
import { m } from './use-i18n'
import { NOTICE_TTL, useNoticesStore } from '../stores/notices'
import { useWorkflowStateStore } from '../stores/workflow-state'

/** Was der Schalter am Epic zeigt. */
export interface EpicSwitchState {
  on: boolean
  detail: string | undefined
  disabled: boolean
}

export function useAutopilotSwitch() {
  const board = useWorkflowStateStore()
  const notices = useNoticesStore()

  async function report(done: Promise<{ ok: true } | { ok: false; message: string }>): Promise<void> {
    const result = await done
    if (!result.ok) notices.show({ kind: 'window', tone: 'error', text: result.message, ttl: NOTICE_TTL.window })
  }

  function epicState(epic: string): EpicSwitchState {
    const { on, of } = board.autopilotWork.epicCount(epic)
    const partly = on > 0 && on < of
    return {
      on: of > 0 && on === of,
      detail: partly ? m().workflow.features.epics.autopilotShare(on, of) : undefined,
      disabled: of === 0
    }
  }

  return {
    isOn: (feature: Feature): boolean => board.autopilotWork.isOn(feature),
    epicState,
    switchFeature: (feature: Feature, on: boolean): Promise<void> =>
      report(board.autopilotWork.switchFeatures([feature.id], on)),
    switchEpic: (epic: string, on: boolean): Promise<void> => report(board.autopilotWork.switchEpic(epic, on))
  }
}
