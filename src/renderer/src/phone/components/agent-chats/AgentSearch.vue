<script setup lang="ts">
import { computed, ref, nextTick, useTemplateRef } from 'vue'
import { Search } from '@lucide/vue'
import UButton from '@nuxt/ui/components/Button.vue'
import type { RemoteInboxRow } from '../../../../../shared/remote/inbox'
import { usePhone } from '../../composables/use-phone'
import { useChatSearch } from '../../composables/use-chat-search'
import { useRemoteText } from '../../composables/use-remote-text'
import { agentList, type ChatProject } from '../../inbox/agent-chats'
import BottomSheet from '../frame/BottomSheet.vue'
import AgentRows from './AgentRows.vue'
import AgentSessions from './AgentSessions.vue'
const props = defineProps<{ project: ChatProject; rows: RemoteInboxRow[]; archive?: string }>()
defineEmits<{ open: [row: RemoteInboxRow]; pick: [address: string] }>()
const t = useRemoteText()
const { seen } = usePhone().inbox
const button = useTemplateRef<{ $el: HTMLElement }>('button')
const visible = ref(false)
const query = ref('')
const input = useTemplateRef('input')
const title = computed(() => (props.archive ? t.value.chats.people.searchArchive : t.value.chats.people.search))
const needle = computed(() => query.value.trim().toLowerCase())
const people = computed(() => {
  if (props.archive || !needle.value) return []
  const found = props.project.contacts?.filter((c) => c.name.toLowerCase().includes(needle.value)) ?? []
  return agentList(found, props.rows, 'all', seen)
})
const { matches, busy, failed, retry } = useChatSearch(
  () => props.project.id,
  query,
  () => props.rows,
  () => props.archive
)
const fallback = computed(() =>
  people.value.length || matches.value.length ? t.value.chats.people.localOnly : t.value.chats.people.noLocal
)
const showRows = computed(
  () => needle.value && (matches.value.length || (!people.value.length && !busy.value && !failed.value))
)
async function show() {
  visible.value = true
  await nextTick()
  input.value?.focus()
}
async function close() {
  query.value = ''
  visible.value = false
  await nextTick()
  button.value?.$el.focus({ preventScroll: true })
}
</script>
<template>
  <UButton
    ref="button"
    square
    :icon="Search"
    variant="ghost"
    color="neutral"
    :aria-label="title"
    aria-haspopup="dialog"
    @click="show"
  />
  <BottomSheet v-if="visible" :title="title" steady @close="close">
    <div class="sticky top-0 z-1 bg-elevated px-4 pt-1 pb-2">
      <input
        ref="input"
        v-model="query"
        type="search"
        enterkeyhint="search"
        autocapitalize="off"
        autocomplete="off"
        autocorrect="off"
        spellcheck="false"
        maxlength="160"
        class="w-full min-h-11 rounded-xl border-accented bg-default px-3 text-base"
        :placeholder="title"
        :aria-label="title"
        @keydown.esc.stop.prevent="close"
        @keydown.enter.prevent
      />
    </div>
    <div class="px-2">
      <p v-if="busy || failed" role="status" class="px-2 text-sm text-muted">
        {{ busy ? t.waits.chats : fallback }}
      </p>
      <UButton v-if="failed" variant="ghost" @click="retry">{{ t.retry }}</UButton>
      <AgentRows :people="people" @pick="$emit('pick', $event)" />
      <AgentSessions v-if="showRows" :rows="matches" :archive="!!archive" :seen="seen" @open="$emit('open', $event)" />
    </div>
  </BottomSheet>
</template>
