<script setup lang="ts">
/** Ein anderes Ziel als die Aktion der Seite. Keine Freigabe, Datei oder Terminaleingabe wird mitgeschickt. */
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import type { InboxContact } from '../../../../../shared/inbox-view'
import type { InboxProblem } from '../../api/inbox'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import { useConnection } from '../../composables/use-connection'
import { agentDraftKey, useAgentPlace } from '../../composables/use-agent-draft'
import { useInboxOrder, sendMain } from '../../composables/use-inbox-order'
import PhoneComposer from './PhoneComposer.vue'
import WaitingLine from '../ui/WaitingLine.vue'
import ScreenNotice from '../frame/ScreenNotice.vue'
import AgentRecipient from '../agent-chats/AgentRecipient.vue'

const props = defineProps<{
  fresh: boolean
  focused: boolean
  project: string
  recipient: InboxContact | undefined
  contacts: InboxContact[]
  members?: InboxContact[] | undefined
  separate: boolean
  locked: boolean
}>()
const emit = defineEmits<{ pick: [address: string]; sent: [name: string] }>()
const original = defineModel<string>({ required: true })
const { inbox, sessions, navigation } = usePhone()
const t = useRemoteText()
const { online, device } = useConnection()
const { act, acting } = useInboxOrder()
const problem = ref<InboxProblem>()
const place = useAgentPlace()
const key = computed(() => agentDraftKey(props.project, props.recipient?.address, place?.chat))
/** Im Chat geht ein beiseitegelegter Entwurf vor, bis er abgeschickt oder geleert ist. */
const own = computed(() => props.separate || (!!place && sessions.drafts.has(key.value)))
const text = computed({
  get: () => (own.value ? sessions.draftOf(key.value) : original.value),
  set: (value: string) => {
    if (own.value) sessions.drafts.set(key.value, value)
    else original.value = value
  }
})
const busy = computed(() => props.locked || acting.value)
const ready = computed(
  () => online.value && device.value.start && !!text.value.trim() && !!props.recipient && !busy.value
)
/** Ein geleerter Entwurf gilt nicht mehr, sobald das Feld etwas anderes zeigt. */
function dropEmpty(at: string): void {
  if (!sessions.draftOf(at).trim()) sessions.drafts.delete(at)
}
dropEmpty(key.value)
watch(key, (now, before) => [now, before].forEach(dropEmpty), { flush: 'sync' })
const underway = (on: boolean): void => {
  if (place) place.sending.value = on
}
watch(acting, underway, { flush: 'sync' })
onBeforeUnmount(() => {
  dropEmpty(key.value)
  underway(false)
})
async function submit() {
  const contact = props.recipient
  if (!contact || !ready.value) return
  const sent = text.value
  problem.value = undefined
  const route = navigation.route.value
  const { chat, reason } = props.fresh
    ? await act({ kind: 'begin', to: contact.address, body: sent.trim() }, props.project)
    : await sendMain(inbox.rows.value, act, props.project, contact.address, sent.trim())
  problem.value = reason
  if (reason) return
  if (own.value) sessions.clearDraft(key.value, sent)
  else if (text.value === sent) text.value = ''
  void inbox.refresh()
  emit('sent', contact.name)
  if (props.fresh && chat && navigation.route.value === route) {
    const [title = sent] = sent.split('\n')
    navigation.openInbox({
      id: chat,
      title,
      agents: [contact.name],
      excerpt: title,
      project: inbox.projects.value.find((p) => p.id === props.project)?.name ?? '',
      quietMs: 0
    })
  }
}
</script>
<template>
  <ScreenNotice alert :text="recipient ? problem && t.inbox.problem[problem] : t.inbox.problem.recipient" />
  <WaitingLine v-if="acting" :text="t.sending" :late="t.waits.late" />
  <PhoneComposer
    v-model="text"
    :ready="ready"
    :locked="busy"
    :focused="focused"
    :placeholder="fresh ? t.newSession : t.placeholder"
    :label="fresh ? t.newSession : t.chats.people.main"
    @send="submit"
  >
    <template #toolbar>
      <AgentRecipient
        :contacts="contacts"
        :members="members"
        :recipient="recipient"
        :fresh="fresh"
        :standard="!members"
        :disabled="busy"
        @pick="$emit('pick', $event)"
      />
      <span class="shrink-0 text-xs text-muted">{{ fresh ? t.newSession : t.chats.people.main }}</span>
    </template>
  </PhoneComposer>
</template>
