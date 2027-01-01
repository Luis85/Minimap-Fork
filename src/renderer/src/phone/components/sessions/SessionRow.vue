<script setup lang="ts">
/** Eine Session als Zeile, überall gleich: Titel, Stand, wie lange sie ruht, ihr Pull Request, Projekt, Ort, Worktree und was sie gerade will. */
import { computed } from 'vue'
import { Bot, FolderGit2, Lock } from '@lucide/vue'
import type { RemoteRow } from '../../../../../shared/remote'
import { useRemoteText } from '../../composables/use-remote-text'
import { pullNumber } from '../../pulls/pull-words'
import { stateWord, waitingText } from '../../sessions/row-words'
import { isReadOnly } from '../../sessions/session-groups'
import { chatLooks } from '../../state-looks'
import AgeWord from '../ui/AgeWord.vue'
import RowButton from '../ui/RowButton.vue'
import StateWord from '../ui/StateWord.vue'

const props = defineProps<{
  row: RemoteRow
  selected?: boolean
  /** Das nennt schon die Überschrift oder die Ansicht. */
  without?: readonly ('project' | 'pull')[]
  /** Unter ihm steht Ungelesenes, das die Liste gerade nicht zeigt. */
  hides?: boolean
  /** Der Titel des Chats, aus dem dieser abzweigte, wenn sie unter ihm steht. */
  origin?: string
  /** Der Agent, zu dem sie gehört, wenn ihn nicht schon die Überschrift nennt. */
  agent?: string | undefined
}>()
defineEmits<{ open: [] }>()
const t = useRemoteText()
const locked = computed(() => isReadOnly(props.row))
const word = computed(() => stateWord(props.row, t.value))
/** Der Chat selbst ist der Normalfall und braucht kein Wort. */
const place = computed(() => {
  const { idea, place: where } = props.row
  if (idea) return t.value.idea.one
  return where && where !== 'chat' ? t.value.place[where] : undefined
})
/** Was ihn hervorhebt und wie Vorleser es hören: Ungelesenes in ihm oder darunter. */
const unseen = computed(() => {
  if (props.row.unread) return t.value.unseen
  return props.hides ? t.value.unseenBelow : undefined
})
const number = computed(() => {
  const { pull } = props.row
  return props.without?.includes('pull') || pull?.number === undefined ? undefined : pullNumber(pull)
})
const waiting = computed(() => waitingText(props.row, t.value))
</script>

<template>
  <RowButton
    :title="row.title"
    :row="row.id"
    plain
    :tone="unseen ? 'new' : 'seen'"
    class="aria-[current]:bg-elevated"
    :aria-current="selected || undefined"
    @click="$emit('open')"
  >
    <span v-if="origin !== undefined" class="sr-only">{{ t.tree.of(origin) }}</span>
    <span v-if="unseen" class="sr-only">{{ unseen }}</span>
    <StateWord :look="chatLooks[row.status]" :text="word" />
    <AgeWord v-if="row.quietMs !== undefined" :ms="row.quietMs" />
    <span v-if="number">{{ number }}</span>
    <span v-if="!without?.includes('project')" class="wrap-anywhere">{{ row.project }}</span>
    <span v-if="place || locked" class="inline-flex items-center gap-1"
      ><Lock v-if="locked" class="size-3.5" role="img" :aria-label="t.readOnly" />{{ place }}</span
    >
    <span v-if="agent !== undefined" class="inline-flex max-w-44 min-w-0 items-center gap-1"
      ><Bot class="size-3.5 flex-none" role="img" :aria-label="t.chats.people.agent" /><span class="truncate">{{
        agent
      }}</span></span
    >
    <span v-if="row.worktree" class="inline-flex max-w-44 min-w-0 items-center gap-1"
      ><FolderGit2 class="size-3.5 flex-none" role="img" :aria-label="t.linked.kinds.worktree" /><span
        class="truncate"
        >{{ row.worktree }}</span
      ></span
    >
    <span v-if="waiting" data-slot="row-asks" class="line-clamp-2 basis-full wrap-anywhere text-default">{{
      waiting
    }}</span>
  </RowButton>
</template>
