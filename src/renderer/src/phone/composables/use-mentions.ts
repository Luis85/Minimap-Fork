/** Die Einträge aus Minimap an der Nachricht eines Eingabefelds (remote-control/246): wählen, abwählen, behalten. */
import { computed, reactive, shallowReactive } from 'vue'
import {
  MAX_MENTIONS,
  mentionKey,
  type FindScope,
  type RemoteMention,
  type RemoteMentionRef
} from '../../../../shared/remote/mentions'
import { markGone, scopeKey, type HeldMentions, type Mention, type MentionStore } from '../mentions-store'

export const createMentionStore = (): MentionStore => shallowReactive(new Map<string, HeldMentions>())

/** `scope`: worin gesucht wird; ohne geht hier keiner. `away`: Die Nachricht ist unterwegs und zeigt sie selbst. */
export function useMentions(
  store: MentionStore,
  place: () => string,
  scope: () => FindScope | undefined,
  away: () => boolean
) {
  const held = computed((): readonly Mention[] => {
    const at = store.get(place())
    const now = scope()
    return at && now && at.scope === scopeKey(now) ? at.list : []
  })
  function keep(list: readonly Mention[]): void {
    const now = scope()
    if (now) store.set(place(), { scope: scopeKey(now), list })
  }
  const has = (ref: RemoteMentionRef): boolean => held.value.some((one) => mentionKey(one) === mentionKey(ref))
  const remove = (ref: RemoteMentionRef): void => keep(held.value.filter((one) => mentionKey(one) !== mentionKey(ref)))
  /** Noch nicht genannte kommen dazu, bis die Nachricht voll ist. */
  const add = (found: readonly (RemoteMention & Pick<Mention, 'gone'>)[]): void =>
    keep([...held.value, ...found.filter((one) => !has(one))].slice(0, MAX_MENTIONS))
  return reactive({
    list: computed(() => (away() ? [] : held.value)),
    scope: computed(scope),
    full: computed(() => held.value.length >= MAX_MENTIONS),
    /** Einer ist nicht mehr da: Ohne ihn geht die Nachricht nur, wenn ihn jemand entfernt. */
    lost: computed(() => held.value.some(({ gone }) => gone)),
    has,
    add,
    remove,
    lose: (missing: readonly RemoteMentionRef[], from = place()) => markGone(store, [from], missing)
  })
}
export type MentionInput = ReturnType<typeof useMentions>
