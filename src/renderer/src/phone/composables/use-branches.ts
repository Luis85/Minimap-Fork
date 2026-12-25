/** Hauptchat und Abzweigungen führen zueinander: was aus der offenen Session abzweigte und woraus sie selbst. */
import { computed, ref } from 'vue'
import type { RemoteRow } from '../../../../shared/remote'

export function useBranches(props: Readonly<{ session: RemoteRow; rows?: readonly RemoteRow[] | undefined }>) {
  /** Was aus dem Hauptchat abzweigte, in der Folge der Liste. */
  const branches = computed(() => {
    const { main } = props.session
    return main === undefined ? [] : (props.rows?.filter(({ from }) => from === main) ?? [])
  })
  /** Der Hauptchat, aus dem sie abzweigte. */
  const origin = computed(() => {
    const { from } = props.session
    return from === undefined ? undefined : props.rows?.find(({ main }) => main === from)
  })
  /** Jemand wollte die Abzweigungen statt des Gesprächs sehen. */
  const listing = ref(false)
  const listed = computed(() => listing.value && branches.value.length > 0)
  return { branches, origin, listing, listed }
}
