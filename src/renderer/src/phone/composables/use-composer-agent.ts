import { computed, ref, watch } from 'vue'
import type { InboxContact } from '../../../../shared/inbox-view'
import type { ComposerPlaceName } from '../composer/composer-places'
import { usePhone } from './use-phone'
import { useConnection } from './use-connection'

interface Destination {
  at: ComposerPlaceName
  agentProject?: string | undefined
  members?: InboxContact[] | undefined
  recipient?: InboxContact | undefined
  locked?: boolean
}

/** Mitglieder antworten im Gespräch. Andere Empfänger bekommen eine eigene Nachricht, nie die Aktion der Seite. */
export function useComposerAgent(props: Destination, member: (address: string) => void) {
  const { inbox, project, opened, target } = usePhone()
  const { device } = useConnection()
  const team = computed(() => {
    if (!device.value.start || props.at === 'letter') return undefined
    const session = props.at === 'linked' ? target.row.value : opened.session.value
    const id = props.agentProject ?? session?.projectId
    const name = session?.project ?? project.value
    return inbox.projects.value.find((p) => (id ? p.id === id : p.name === name))
  })
  const contacts = computed(() => {
    if (!device.value.start) return []
    const members = props.members ?? []
    return [...members, ...(team.value?.contacts ?? []).filter((c) => !members.some((m) => m.address === c.address))]
  })
  const selected = ref('')
  const recipient = computed(() =>
    selected.value ? contacts.value.find((c) => c.address === selected.value) : props.recipient
  )
  const direct = computed(() => selected.value && team.value?.id)
  watch([() => team.value?.id, () => props.at, () => opened.session.value?.id], () => {
    selected.value = ''
  })
  function pick(address: string) {
    if (props.locked) return
    if (props.members?.some((c) => c.address === address)) {
      selected.value = ''
      member(address)
    } else selected.value = address
  }
  return { contacts, recipient, direct, pick }
}
