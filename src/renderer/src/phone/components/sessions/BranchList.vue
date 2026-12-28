<script setup lang="ts">
/** Die Zweige unter einem Chat der Übersicht; sind es viele, klappt ein Knopf darunter die übrigen auf. */
import UButton from '@nuxt/ui/components/Button.vue'
import { ChevronDown } from '@lucide/vue'
import { computed } from 'vue'
import type { RemoteRow } from '../../../../../shared/remote'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import type { RowPart } from '../../sessions/session-groups'
import { SHOWN_BRANCHES, type branchRows, type ChatTree } from '../../sessions/tree'
import RowMenu from './RowMenu.vue'
import SessionRow from './SessionRow.vue'

const props = defineProps<{
  tree: ChatTree
  /** Die Zweige, die gerade dastehen. */
  rows: ReturnType<typeof branchRows>
  /** Es stehen alle da. */
  unfolded: boolean
  /** Was die Zeile weglässt, weil es schon darüber steht. */
  without: (row: RemoteRow) => ('project' | 'pull')[]
}>()
defineEmits<{ open: [row: RemoteRow]; show: [row: RemoteRow, part: RowPart]; fold: [] }>()
const { selected } = usePhone().opened
const t = useRemoteText()
const rest = computed(() => props.tree.members.length - 1 - SHOWN_BRANCHES)
</script>

<template>
  <ul
    class="mt-0 mr-0 mb-2 ml-5 list-none border-0 border-l-2 border-solid border-accented p-0 pl-1"
    :aria-label="t.tree.under(tree.root.title)"
  >
    <li v-for="{ row, origin, depth } in rows" :key="row.id" class="flex items-center" :class="{ 'pl-4': depth > 1 }">
      <SessionRow
        class="flex-1"
        :row="row"
        :origin="origin.title"
        :without="without(row)"
        :selected="row.id === selected"
        @open="$emit('open', row)"
      />
      <RowMenu :row="row" @show="$emit('show', row, $event)" />
    </li>
    <li v-if="rest > 0">
      <UButton
        class="group px-3 font-normal text-muted"
        :icon="ChevronDown"
        color="neutral"
        variant="ghost"
        :ui="{ leadingIcon: 'group-aria-expanded:rotate-180' }"
        :aria-expanded="unfolded"
        @click="$emit('fold')"
        >{{ unfolded ? t.tree.fewer : t.tree.more(rest) }}</UButton
      >
    </li>
  </ul>
</template>
