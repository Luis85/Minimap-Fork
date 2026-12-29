<script setup lang="ts">
/** Die offene Unterhaltung mit ihren Wegen: zurück, ins Archiv, und was sich mit ihren Aufträgen tun lässt. */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed, ref, useTemplateRef, watch } from 'vue'
import { Archive } from '@lucide/vue'
import type { InboxMove, InboxOrder } from '../../../../../shared/inbox-view'
import { useConnection } from '../../composables/use-connection'
import { useFollowEnd } from '../../composables/use-follow-end'
import { useInboxChat } from '../../composables/use-inbox-chat'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import { openQuestion } from '../../inbox/inbox-reply'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenTop from '../frame/ScreenTop.vue'
import ScreenNotice from '../frame/ScreenNotice.vue'
import ScreenView from '../frame/ScreenView.vue'
import ConfirmDock from '../sessions/ConfirmDock.vue'
import LoadingState from '../ui/LoadingState.vue'
import StaleNotice from '../ui/StaleNotice.vue'
import InboxDock from './InboxDock.vue'
import InboxThread from './InboxThread.vue'

const t = useRemoteText()
const { online, device } = useConnection()
const { navigation, opened, inbox } = usePhone()
const row = opened.inbox
const id = row.value?.id ?? ''
const { chat, fresh, failed, problem, acting, refresh, move } = useInboxChat(id, {
  gone: () => navigation.lost({ tab: 'inbox' }, t.value.inbox.gone),
  changed: () => void inbox.refresh()
})
const shown = computed(() => chat.value?.row ?? row.value)
const context = computed(() => [shown.value?.agents.join(', '), shown.value?.project].filter(Boolean).join(' · '))
const scrolled = useFollowEnd(
  useTemplateRef<{ $el: HTMLElement }>('content'),
  () => `${chat.value?.messages.at(-1)?.id} ${chat.value?.orders.length}`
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
  if (await move({ kind: 'archive', chat: id, on: true })) navigation.go({ tab: 'inbox' }, id)
}
</script>

<template>
  <ScreenView v-if="shown">
    <template #header>
      <ScreenTop :title="shown.title" long @back="navigation.go({ tab: 'inbox' }, id)">
        <span class="truncate">{{ context }}</span>
        <template #end>
          <UButton
            v-if="allowed"
            square
            :icon="Archive"
            color="neutral"
            variant="ghost"
            :aria-label="t.inbox.archiveIt"
            :disabled="locked"
            @click="archive"
          />
        </template>
      </ScreenTop>
    </template>
    <ScreenContent ref="content" chat @scroll.passive="scrolled">
      <LoadingState v-if="!chat" :text="t.waits.messages" form="chat" :failed="failed" @retry="refresh" />
      <InboxThread v-else v-model:option="option" :chat="chat" :allowed="allowed" :locked="locked" @order="act" />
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
