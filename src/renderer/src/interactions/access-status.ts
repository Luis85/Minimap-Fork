/**
 * Das Wort zur Aktivierung der Entscheidungen in „Dieser Ordner“ (agent-driven-interactions/10): nicht unterstützt
 * (dieser Build bereitet keinen Lauf vor, oder die CLI nimmt den Server nicht an; dann gesperrt), nicht gespeichert,
 * aktiv oder inaktiv. Status steht immer auch als Wort.
 */
import type { InteractionAccessState } from '../../../shared/contract/interaction-access'
import type { NativeCapabilities } from '../../../shared/sessions/native-provider'

export type AccessWord = 'active' | 'inactive' | 'unsupported' | 'unsaved'
type Support = NativeCapabilities['features']['interactions']

export function accessStatusOf(
  state: InteractionAccessState,
  support: Support,
  unsaved: boolean
): { word: AccessWord; disabled: boolean } {
  if (!state.available || support === 'unsupported') return { word: 'unsupported', disabled: true }
  if (unsaved) return { word: 'unsaved', disabled: false }
  return { word: state.active ? 'active' : 'inactive', disabled: false }
}
