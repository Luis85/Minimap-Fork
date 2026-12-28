<script setup lang="ts">
/** Ein Epic, „Übergreifend“ oder „Ohne Epic“ im Backlog (remote-control/325). Zugeklappt nennt es, was darunter steht und wie viel davon dich braucht. */
import { CircleAlert } from '@lucide/vue'
import { computed } from 'vue'
import { useRemoteText } from '../../composables/use-remote-text'
import type { GroupLine } from '../../pulls/feature-tree'
import RowButton from '../ui/RowButton.vue'
import RowNote from '../ui/RowNote.vue'

const props = defineProps<{
  line: GroupLine
  shut: boolean
  /** So viele darunter brauchen dich. */
  needing: number
}>()
const t = useRemoteText()
const words = computed(() => t.value.pulls.features)
const title = computed(() => {
  const { of } = props.line
  return typeof of === 'string' ? words.value[of] : of.epic
})
const count = computed(() =>
  props.line.of === 'across' ? words.value.inWork(props.line.count) : words.value.count(props.line.count)
)
</script>

<template>
  <RowButton
    :title="title"
    single
    plain
    class="min-h-11! [&_[data-slot=row-title]]:text-sm [&_[data-slot=row-title]]:text-muted"
  >
    <template v-if="shut" #default>{{ count }}</template>
    <template v-if="shut && needing" #note
      ><RowNote :note="{ text: t.pulls.row.waitsBelow(needing), icon: CircleAlert, tone: 'yours' }"
    /></template>
  </RowButton>
</template>
