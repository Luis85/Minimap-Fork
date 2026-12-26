/** Die Übersicht umstellen (remote-control/210): ob gerade geordnet wird, was dabei stehen bleibt und wohin der Fokus geht. */
import { computed, nextTick, ref, shallowRef, type ComputedRef } from 'vue'
import { besideAt } from '../sessions/reorder'
import type { ChatGroup } from '../sessions/session-groups'
import { usePhone } from './use-phone'
import { useRemoteText } from './use-remote-text'

/** Der Knopf, der ein Gespräch eine Stelle weiterstellt. */
export const stepSpot = (id: string, step: -1 | 1): string => (step < 0 ? 'up-' : 'down-') + id

export function useChatMoves(
  /** Die Gruppen, wie der letzte Stand sie zeigt. */
  latest: ComputedRef<ChatGroup[]>,
  /** Die Übersicht zeigt die eigene Reihenfolge, und das Handy darf sie ändern. */
  allowed: () => boolean
) {
  const { sessions } = usePhone()
  const t = useRemoteText()
  const wanted = ref(false)
  const possible = computed(() => allowed() && latest.value.some(({ trees }) => trees.length > 1))
  /** Unter dem Finger verschiebt kein neuer Stand etwas. */
  const kept = shallowRef<ChatGroup[]>()
  const said = ref('')

  /** Stellt ein Gespräch in seiner Gruppe um; zusammen mit ihm bewegen sich seine Zweige. */
  function move({ trees }: ChatGroup, from: number, to: number): void {
    const ids = trees.map(({ root }) => root.id)
    const place = besideAt(ids, from, to)
    const moved = trees[from]
    if (!moved || !place || to < 0 || to >= ids.length) return
    void sessions.move(moved.root.id, place)
    said.value = t.value.chats.moved(moved.root.title, to + 1, ids.length)
  }
  /** Eine Stelle weiter; am Ende der Gruppe geht der Fokus auf den anderen Knopf. */
  async function step(group: ChatGroup, from: number, by: -1 | 1): Promise<void> {
    const id = group.trees[from]?.root.id
    move(group, from, from + by)
    await nextTick()
    if (id === undefined) return
    const spots = [by, by === 1 ? (-1 as const) : (1 as const)].map((way) => document.getElementById(stepSpot(id, way)))
    spots.find((spot) => spot && !spot.matches(':disabled'))?.focus({ preventScroll: true })
  }
  return {
    possible,
    ordering: computed({ get: () => wanted.value && possible.value, set: (on) => (wanted.value = on) }),
    groups: computed(() => kept.value ?? latest.value),
    hold: (on: boolean): void => void (kept.value = on ? latest.value : undefined),
    move,
    step,
    /** Für Vorleser. */
    said
  }
}
