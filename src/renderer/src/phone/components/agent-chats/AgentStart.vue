<script setup lang="ts">
import UButton from '@nuxt/ui/components/Button.vue'
import { computed, ref } from 'vue'
import type { InboxContact } from '../../../../../shared/inbox-view'
import { contactLabel, type ChatProject } from '../../inbox/agent-chats'
import type { InboxProblem } from '../../api/inbox'
import { usePhone } from '../../composables/use-phone'
import { useConnection } from '../../composables/use-connection'
import { sendMain, useInboxOrder } from '../../composables/use-inbox-order'
import { useRemoteText } from '../../composables/use-remote-text'
import { SHIPPED_AGENT_ADDRESS } from '../../../../../shared/agent-profiles/shipped-agent'
import AgentRecipient from './AgentRecipient.vue'
import ComposerDock from '../composer/ComposerDock.vue'
import WaitingLine from '../ui/WaitingLine.vue'
import ScreenNotice from '../frame/ScreenNotice.vue'

const props = defineProps<{ project: ChatProject; contact?: InboxContact; primary: boolean }>()
const emit = defineEmits<{ started: [id: string] }>()
const t = useRemoteText()
const { sessions, inbox, target, navigation } = usePhone()
const { device, online } = useConnection()
const { act, acting } = useInboxOrder()
const problem = ref<InboxProblem>()
const key = JSON.stringify(['agent', props.project.id, props.contact?.address, props.primary])
const contacts = computed(() => props.project.contacts ?? [])
const recipientKey = key + '-to'
const recipient = computed(() => {
  const chosen = sessions.draftOf(recipientKey)
  if (chosen) return contacts.value.find((c) => c.address === chosen)
  return (
    props.contact ??
    inbox.preferred(props.project) ??
    contacts.value.find((c) => c.address === SHIPPED_AGENT_ADDRESS) ??
    contacts.value[0]
  )
})
function pick(address: string) {
  if (acting.value) return
  listeners.value = listeners.value.filter((id) => id !== address)
  sessions.drafts.set(recipientKey, address)
  problem.value = undefined
}
const text = computed({
  get: () => sessions.draftOf(key),
  set: (value: string) => {
    sessions.drafts.set(key, value)
    if (!value && !props.contact) sessions.drafts.delete(recipientKey)
    // Der Entwurf behält sein Ziel, auch wenn sich die Kontaktliste in der Zwischenzeit ändert.
    if (!props.contact && recipient.value && value) sessions.drafts.set(recipientKey, recipient.value.address)
  }
})
const ready = computed(
  () => online.value && !!recipient.value && !!text.value.trim() && device.value.start && !target.shown.value
)
const words = computed(() => ({
  empty: props.primary ? t.value.chats.people.writeMain : t.value.newSession,
  name: props.primary ? t.value.chats.people.main : t.value.newSession
}))
const listenersKey = key + '-listeners'
const listeners = computed({
  get: () => sessions.draftOf(listenersKey).split('\n').filter(Boolean),
  set: (ids: string[]) => sessions.drafts.set(listenersKey, ids.join('\n'))
})
const absent = computed(() => listeners.value.some((id) => !contacts.value.some((c) => c.address === id)))
const others = computed(() => contacts.value.filter((c) => c.address !== recipient.value?.address))
const canInvite = computed(() => !props.primary && (others.value.length || absent.value) && device.value.start)
function removeMissing() {
  listeners.value = listeners.value.filter((id) => contacts.value.some((c) => c.address === id))
}
async function submit() {
  const sent = text.value
  const agent = recipient.value
  if (!ready.value || acting.value || !agent || absent.value) return
  problem.value = undefined
  const { chat, reason } = props.primary
    ? await sendMain(inbox.rows.value, act, props.project.id, agent.address, sent.trim())
    : await act(
        { kind: 'begin', body: sent.trim(), to: agent.address, listeners: [...listeners.value] },
        props.project.id
      )
  problem.value = reason
  if (chat && !reason) {
    sessions.clearDraft(key, sent)
    if (!text.value) sessions.drafts.delete(listenersKey)
    if (!text.value) sessions.clearDraft(recipientKey, agent.address)
  }
  await inbox.refresh()
  if (chat && !reason) emit('started', chat)
}
</script>
<template>
  <WaitingLine v-if="acting" class="mx-4 py-1" :text="t.sending" :late="t.waits.late" />
  <ScreenNotice alert :text="absent ? t.chats.people.invalidMembers : undefined" />
  <ScreenNotice alert :text="problem && t.inbox.problem[problem]" />
  <details v-if="contact && canInvite" class="max-h-36 overflow-y-auto px-4 text-sm">
    <summary class="cursor-pointer py-3 text-primary">{{ t.chats.people.invite }} · {{ listeners.length }}</summary>
    <UButton v-if="absent" variant="ghost" @click="removeMissing">{{ t.chats.people.removeMissing }}</UButton>
    <p v-if="recipient">{{ t.chats.people.hint(recipient.name) }}</p>
    <label v-for="other in others" :key="other.address" class="flex min-h-11 items-center gap-2 wrap-anywhere">
      <input
        v-model="listeners"
        type="checkbox"
        :value="other.address"
        :disabled="acting || (!listeners.includes(other.address) && listeners.length >= 12)"
      />{{ contactLabel(other, contacts) }}
    </label>
  </details>

  <ComposerDock
    v-model="text"
    at="letter"
    :allowed="device.start"
    :ready="ready && !absent"
    :words="words"
    :locked="acting"
    @send="submit"
    @device="navigation.toSettings"
  >
    <template #toolbar>
      <AgentRecipient :disabled="acting || !contacts.length" :contacts="contacts" :recipient="recipient" @pick="pick" />
    </template>
  </ComposerDock>
</template>
