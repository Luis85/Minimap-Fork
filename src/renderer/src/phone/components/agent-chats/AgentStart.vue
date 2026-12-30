<script setup lang="ts">
import { computed, ref } from 'vue'
import type { InboxContact } from '../../../../../shared/inbox-view'
import type { ChatProject } from '../../inbox/agent-chats'
import type { InboxProblem } from '../../api/inbox'
import { usePhone } from '../../composables/use-phone'
import { useConnection } from '../../composables/use-connection'
import { useInboxOrder } from '../../composables/use-inbox-order'
import { useRemoteText } from '../../composables/use-remote-text'
import ComposerDock from '../composer/ComposerDock.vue'
import ScreenNotice from '../frame/ScreenNotice.vue'

const props = defineProps<{ project: ChatProject; contact: InboxContact; primary: boolean }>()
const emit = defineEmits<{ started: [id: string] }>()
const t = useRemoteText()
const { sessions, inbox, target, navigation } = usePhone()
const { device, online } = useConnection()
const { act, acting } = useInboxOrder()
const problem = ref<InboxProblem>()
const key = JSON.stringify(['agent', props.project.id, props.contact.address, props.primary])
const text = computed({ get: () => sessions.draftOf(key), set: (value) => sessions.drafts.set(key, value) })
const listeners = ref<string[]>([])
const others = computed(() => props.project.contacts?.filter((c) => c.address !== props.contact.address) ?? [])
async function submit() {
  const sent = text.value
  if (!sent.trim() || acting.value || !device.value.start || !online.value || target.shown.value) return
  const { chat, reason } = await act(
    {
      kind: 'begin',
      body: sent.trim(),
      to: props.contact.address,
      ...(props.primary ? { primary: true as const } : { listeners: [...listeners.value] })
    },
    props.project.id
  )
  problem.value = reason
  if (chat && !reason) sessions.clearDraft(key, sent)
  await inbox.refresh()
  if (chat && !reason) emit('started', chat)
}
</script>
<template>
  <template v-if="!target.shown.value">
    <ScreenNotice alert :text="problem && t.inbox.problem[problem]" />
    <details v-if="!primary && others.length && device.start" class="max-h-36 overflow-y-auto px-4 text-sm">
      <summary class="cursor-pointer py-3 text-primary">{{ t.chats.people.invite }} · {{ listeners.length }}</summary>
      <p>{{ t.chats.people.hint }} · {{ contact.name }}</p>
      <label v-for="other in others" :key="other.address" class="flex min-h-11 items-center gap-2 wrap-anywhere">
        <input
          v-model="listeners"
          type="checkbox"
          :value="other.address"
          :disabled="acting || (!listeners.includes(other.address) && listeners.length >= 12)"
        />{{ other.name }}
      </label>
    </details>
    <p class="mx-4 my-1 truncate text-sm text-muted">
      {{ primary ? t.chats.people.main : t.chats.people.fresh }} · {{ contact.name }}
    </p>
    <ComposerDock
      v-model="text"
      at="letter"
      :allowed="device.start"
      :ready="online && !!text.trim()"
      :locked="acting"
      @send="submit"
      @device="navigation.toSettings"
    />
  </template>
</template>
