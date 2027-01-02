/**
 * Wann ein Check von selbst startet (checks/14): Ausgeschaltet ist die Auswahl nur ein Vorschlag auf dem Handy.
 * Eingeschaltet fragt jedes weitere Ereignis nach, eines weniger gilt sofort; ohne eines ist er aus.
 */
import { computed, shallowRef } from 'vue'
import { CHECK_STARTS, type CheckStart } from '../../../../shared/pr-checks'
import type { RemoteCheck } from '../../../../shared/remote/checks'
import type { useCheckOrder } from './use-check-order'

export function useCheckAutomatic(
  check: () => RemoteCheck | undefined,
  give: ReturnType<typeof useCheckOrder>['give']
) {
  const picked = shallowRef<CheckStart[]>()
  /** Für diese Ereignisse steht die Rückfrage da. */
  const asked = shallowRef<CheckStart[]>()
  const on = computed(() => check()?.automatic === 'on')
  const events = computed(() => (on.value ? undefined : picked.value) ?? check()?.events ?? [])

  function order(kind: 'switch-on' | 'narrow' | 'switch-off', next?: CheckStart[]): void {
    const now = check()
    asked.value = undefined
    picked.value = next ?? events.value
    if (now) void give(now, kind, next && { events: next })
  }
  function toggle(wanted: boolean): void {
    if (wanted) asked.value = events.value
    else order('switch-off')
  }
  function pick(name: CheckStart, wanted: boolean): void {
    const next = CHECK_STARTS.filter((one) => (one === name ? wanted : events.value.includes(one)))
    if (!on.value) picked.value = next
    else if (wanted) asked.value = next
    else if (next.length) order('narrow', next)
    else order('switch-off')
  }
  return {
    events,
    asked,
    toggle,
    pick,
    confirm: (): void => order('switch-on', asked.value),
    keep: (): void => void (asked.value = undefined)
  }
}
