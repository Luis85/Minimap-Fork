<script setup lang="ts">
import InboxState from '../inbox/InboxState.vue'
import { computed } from 'vue'
import { Archive, Plus } from '@lucide/vue'
import UButton from '@nuxt/ui/components/Button.vue'
import type { RemoteInboxRow } from '../../../../../shared/remote/inbox'
import { usePhone } from '../../composables/use-phone'
import { useConnection } from '../../composables/use-connection'
import { useRemoteText } from '../../composables/use-remote-text'
import AgeWord from '../ui/AgeWord.vue'
import RowButton from '../ui/RowButton.vue'
import DirectoryMenu from './DirectoryMenu.vue'
import AgentPortrait from './AgentPortrait.vue'
const props = defineProps<{
  project?: string
  rows: RemoteInboxRow[]
  archive: boolean
  address?: string
  seen: Map<string, string>
  /** So viele angehängte Sessions stehen darunter (535). */
  attached?: number
}>()
defineEmits<{ open: [row: RemoteInboxRow]; start: []; archives: [] }>()
const t = useRemoteText()
const { device } = useConnection()
const { inbox } = usePhone()
const showActions = computed(() => props.address && !props.archive)
const count = computed(() => props.rows.length + (props.attached ?? 0))
const portraitWidth = computed(() => (props.project ? 'w-11' : 'w-10'))
function emptyLabel() {
  if (props.archive) return t.value.inbox.emptyArchive
  return props.address ? t.value.chats.people.none : t.value.chats.people.empty
}
function unread(row: RemoteInboxRow) {
  return row.latest && props.seen.get(row.id) !== row.latest
}
function title(row: RemoteInboxRow) {
  return row.primary ? t.value.chats.people.main : row.title
}
function relationship(row: RemoteInboxRow) {
  if (!props.address || !row.lead) return row.agents.join(', ')
  return row.lead === props.address ? t.value.chats.people.lead : t.value.chats.people.listening
}
function participants(row: RemoteInboxRow) {
  const project = inbox.list.value?.projects.find((item) => item.id === row.projectId)
  return row.members?.slice(0, 2).map((id, index) => {
    const contact = project?.contacts?.find((c) => c.address === id) ?? project?.resting?.find((c) => c.address === id)
    return { id, name: row.agents[index] ?? id, avatar: contact?.avatar }
  })
}
</script>
<template>
  <div v-if="showActions" class="flex min-h-12 items-center gap-1 border-t border-default pt-1">
    <h2 class="m-0 grow text-base font-semibold">
      {{ t.chats.people.sessions }}
      <span class="text-sm font-normal text-muted">{{ count }}</span>
    </h2>
    <UButton :icon="Archive" color="neutral" variant="ghost" @click="$emit('archives')">{{ t.inbox.archive }}</UButton>
    <UButton
      v-if="device.start"
      square
      :icon="Plus"
      variant="ghost"
      :aria-label="t.chats.people.fresh"
      @click="$emit('start')"
    />
  </div>
  <p v-if="!count" class="py-4 text-sm text-muted">
    {{ emptyLabel() }}
  </p>
  <div v-for="row in rows" :key="row.id" class="flex min-w-0 items-center">
    <RowButton :single="!!project" :row="row.id" :plain="!!project" :title="title(row)" @click="$emit('open', row)">
      <template #mark>
        <span :class="portraitWidth" class="flex -space-x-3">
          <AgentPortrait
            v-for="{ id, name, avatar } in participants(row)"
            :key="id"
            :address="id"
            :name="name"
            :avatar="avatar"
            small
          />
        </span>
      </template>
      <span v-if="row.archived">{{ t.inbox.archive }}</span>
      <span class="truncate">{{ relationship(row) }}</span>
      <InboxState :row="row" :mark="!!project"
        ><AgeWord class="shrink-0" :class="{ 'max-[359px]:sr-only': project }" :ms="row.quietMs"
      /></InboxState>
      <span v-if="unread(row)" class="shrink-0 rounded-full bg-primary px-2 text-xs font-semibold text-inverted"
        >1<span class="sr-only"> {{ t.chats.people.unread }}</span></span
      >
      <template #note
        ><span
          class="line-clamp-2 text-sm wrap-anywhere"
          :class="{ 'text-primary': row.prompt, 'text-muted': !row.prompt }"
          >{{ row.prompt ?? row.excerpt }}</span
        ></template
      >
    </RowButton>
    <DirectoryMenu v-if="project" group :project="project" :id="row.id" :name="row.title" />
  </div>
</template>
