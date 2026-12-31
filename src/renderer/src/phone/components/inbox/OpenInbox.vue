<script setup lang="ts">
/** Die offene Unterhaltung mit ihren Wegen: zurück, ins Archiv, und was sich mit ihren Aufträgen tun lässt. */

import { computed, ref, useTemplateRef, watch } from 'vue'

import type { RemoteInboxRow } from '../../../../../shared/remote/inbox'
import type { InboxMove, InboxOrder } from '../../../../../shared/inbox-view'
import { useConnection } from '../../composables/use-connection'
import { useFollowEnd } from '../../composables/use-follow-end'
import { useInboxChat } from '../../composables/use-inbox-chat'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import { openQuestion } from '../../inbox/inbox-reply'
import ScreenContent from '../frame/ScreenContent.vue'

import ScreenNotice from '../frame/ScreenNotice.vue'
import ScreenView from '../frame/ScreenView.vue'
import ConfirmDock from '../sessions/ConfirmDock.vue'
import LoadingState from '../ui/LoadingState.vue'
import StaleNotice from '../ui/StaleNotice.vue'
import ConversationHeading from './ConversationHeading.vue'
import InboxDock from './InboxDock.vue'
import InboxThread from './InboxThread.vue'

const t = useRemoteText()
const { online, device } = useConnection()
const { navigation, opened, inbox } = usePhone()
const props = defineProps<{ conversation?: RemoteInboxRow; compact?: boolean }>()
const emit = defineEmits<{ back: [] }>()
const row = computed(() => props.conversation ?? opened.inbox.value)
function back() {
  if (props.conversation) emit('back')
  else navigation.go({ tab: 'inbox' }, id)
}
const id = row.value?.id ?? ''
const { chat, fresh, failed, problem, acting, refresh, move } = useInboxChat(id, {
  gone: () => (props.conversation ? emit('back') : navigation.lost({ tab: 'inbox' }, t.value.inbox.gone)),
  changed: () => void inbox.refresh()
})
const shown = computed(() => chat.value?.row ?? row.value)
const recent = computed(() => {
  const value = chat.value
  if (!value || !props.compact || openQuestion(value) || value.orders.length) return value
  return { ...value, earlier: 0, messages: value.messages.slice(-2) }
})
watch(
  () => chat.value?.row.latest,
  (latest) => {
    if (latest) inbox.seen.set(id, latest)
  },
  { immediate: true }
)
const context = computed(() => {
  const value = shown.value
  if (!value) return ''
  const lead = value.lead && value.agents[value.members?.indexOf(value.lead) ?? -1]
  return [
    lead && value.agents.length > 1 ? t.value.chats.people.lead + ' · ' + lead : value.agents.join(', '),
    value.project
  ]
    .filter(Boolean)
    .join(' · ')
})
const follow = useTemplateRef<{ $el: HTMLElement }>('content')
const scrolled = useFollowEnd(
  computed(() => (props.compact ? null : follow.value)),
  () => (props.compact ? undefined : `${chat.value?.messages.at(-1)?.id} ${chat.value?.orders.length}`)
)
const stale = computed(() => failed.value && !fresh.value)
const locked = computed(() => acting.value || !online.value || !fresh.value)
/** Was dieses Gerät an der Unterhaltung ändern darf; im Archiv nichts. */
const allowed = computed(() => device.value.start && !!chat.value && !chat.value.row.archived)
/** Die gewählte Möglichkeit gilt nur für ihre Frage. */
const option = ref('')
watch(
  () => chat.value && openQuestion(chat.value)?.id,
  () => (option.value = '')
)
/** Was einen Lauf beendet oder einen Auftrag wegwirft, fragt nach. */
const asked = ref<{ order: InboxOrder; action: 'stop' | 'cancel' }>()
const orderMove = (order: InboxOrder, action: InboxOrder['actions'][number]): InboxMove => ({
  kind: 'order',
  chat: id,
  order: order.id,
  action
})
function act(order: InboxOrder, action: InboxOrder['actions'][number]): void {
  if (action === 'stop' || action === 'cancel') asked.value = { order, action }
  else void move(orderMove(order, action))
}
async function confirm(): Promise<void> {
  if (!asked.value) return
  await move(orderMove(asked.value.order, asked.value.action))
  asked.value = undefined
}
async function archive(): Promise<void> {
  if (await move({ kind: 'archive', chat: id, on: true })) back()
}
</script>

<template>
  <ScreenView v-if="shown">
    <template #header>
      <slot name="heading">
        <ConversationHeading
          :row="shown"
          :context="context"
          :allowed="allowed"
          :locked="locked"
          @back="back"
          @archive="archive"
      /></slot>
    </template>
    <ScreenContent ref="content" :chat="!compact" @scroll.passive="scrolled">
      <slot name="history" />
      <LoadingState v-if="!recent" :text="t.waits.messages" form="chat" :failed="failed" @retry="refresh" />
      <InboxThread
        v-else
        :compact="compact"
        v-model:option="option"
        :chat="recent"
        :allowed="allowed"
        :locked="locked"
        @order="act"
      />
      <slot name="sessions" />
    </ScreenContent>
    <template v-if="chat" #footer>
      <ScreenNotice alert :text="problem && t.inbox.problem[problem]" />
      <StaleNotice :stale="stale" @retry="refresh" />
      <ConfirmDock
        v-if="asked"
        :question="t.inbox.confirm[asked.action](asked.order.agent)"
        :action="t.inbox.action[asked.action]"
        :locked="locked"
        @confirm="confirm"
        @cancel="asked = undefined"
      />
      <InboxDock v-else :chat="chat" :locked="acting || !fresh" :option="option" :move="move" />
    </template>
  </ScreenView>
</template>
