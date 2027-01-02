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
import WaitingLine from '../ui/WaitingLine.vue'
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
const { chat, fresh, failed, problem, acting, retry, move } = useInboxChat(id, {
  gone: () => (props.conversation ? emit('back') : navigation.lost({ tab: 'inbox' }, t.value.inbox.gone)),
  changed: () => void inbox.refresh()
})
const shown = computed(() => chat.value?.row ?? row.value)
const resting = computed(
  () => inbox.list.value?.projects.find((project) => project.id === shown.value?.projectId)?.resting
)
const recent = computed(() => {
  const value = chat.value
  if (!value || !props.compact || openQuestion(value)) return value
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
const loadingLayout = computed(() => (props.compact ? 'grid min-h-36 items-center [&>*]:mt-0' : ''))
const loadingShape = computed(() => (props.compact ? {} : { form: 'chat' as const }))
const updating = computed(() => !failed.value && !fresh.value)
const progress = computed(() => (acting.value ? t.value.sending : updating.value ? t.value.waits.messages : undefined))
const locked = computed(() => acting.value || !online.value || !fresh.value)
/** Was dieses Gerät an der Unterhaltung ändern darf; im Archiv nichts. */
const allowed = computed(() => device.value.start && !!chat.value && !chat.value.row.archived)
const resumes = computed(() => allowed.value && device.value.control)
/** Die gewählte Möglichkeit gilt nur für ihre Frage. */
const option = ref('')
watch(
  () => chat.value && openQuestion(chat.value)?.id,
  () => (option.value = '')
)
/** Was einen Lauf beendet oder einen Auftrag wegwirft, fragt nach. */
const asked = ref<{ order: InboxOrder; action: 'stop' | 'cancel' } | 'halt'>()
const question = computed(() => {
  if (!asked.value) return undefined
  if (asked.value === 'halt') return { text: t.value.inbox.emergencyAsk, action: t.value.inbox.emergency }
  const { order, action } = asked.value
  return { text: t.value.inbox.confirm[action](order.agent), action: t.value.inbox.action[action] }
})
const haltMove = (on: boolean): InboxMove => ({ kind: 'halt', chat: id, on })
function halt(on: boolean): void {
  if (on) asked.value = 'halt'
  else void move(haltMove(on))
}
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
  await move(asked.value === 'halt' ? haltMove(true) : orderMove(asked.value.order, asked.value.action))
  asked.value = undefined
}
async function archive(): Promise<void> {
  if (await move({ kind: 'archive', chat: id, on: true })) back()
}
</script>

<template>
  <ScreenView v-if="shown">
    <template #header>
      <slot name="heading" :row="shown">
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
      <div v-if="!recent" :class="loadingLayout">
        <LoadingState :text="t.waits.messages" v-bind="loadingShape" :failed="failed" @retry="retry" />
      </div>
      <InboxThread
        v-else
        :compact="compact"
        :bubbles="!!conversation"
        v-model:option="option"
        :chat="recent"
        :resting="resting"
        :allowed="allowed"
        :resumes="resumes"
        :locked="locked"
        @order="act"
        @halt="halt"
      />
      <slot name="sessions" />
    </ScreenContent>
    <template v-if="chat" #footer>
      <ScreenNotice alert :text="problem && t.inbox.problem[problem]" />
      <WaitingLine v-if="progress" class="mx-4 py-1" :text="progress" :late="t.waits.late" />
      <StaleNotice :stale="failed" @retry="retry" />
      <ConfirmDock
        v-if="question"
        :question="question.text"
        :action="question.action"
        :locked="locked"
        @confirm="confirm"
        @cancel="asked = undefined"
      />
      <InboxDock v-else :chat="chat" :locked="acting || !fresh" :option="option" :move="move" />
    </template>
  </ScreenView>
</template>
