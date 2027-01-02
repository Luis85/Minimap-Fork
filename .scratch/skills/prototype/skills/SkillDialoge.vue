<script setup lang="ts">
/** Welcher Dialog offen ist; je Art eine Komponente. */
import { computed } from 'vue'
import { useModel } from './modell'
import NameDialog from './NameDialog.vue'
import VerweisDialog from './VerweisDialog.vue'
import FreigabeDialog from './FreigabeDialog.vue'
import DiffDialog from './DiffDialog.vue'
import FrageDialog from './FrageDialog.vue'
import NotizDialog from './NotizDialog.vue'

const { dialog } = useModel()
const close = () => (dialog.value = undefined)
const named = computed(() => {
  const open = dialog.value
  return open?.kind === 'new' || open?.kind === 'rename' || open?.kind === 'duplicate' ? { kind: open.kind, id: open.id } : undefined
})
const question = computed(() => {
  const open = dialog.value
  if (open?.kind === 'leave') return { kind: open.kind, id: open.to ?? '' }
  return open?.kind === 'delete' || open?.kind === 'detach' ? { kind: open.kind, id: open.id } : undefined
})
const kind = computed(() => dialog.value?.kind)
</script>
<template>
  <NameDialog v-if="named" :mode="named.kind" :id="named.id" @close="close" />
  <VerweisDialog v-else-if="kind === 'reference'" @close="close" />
  <FreigabeDialog v-else-if="kind === 'grant'" @close="close" />
  <DiffDialog v-else-if="kind === 'compare' || kind === 'preview'" :mode="kind" @close="close" />
  <FrageDialog v-else-if="question" :mode="question.kind" :id="question.id" @close="close" />
  <NotizDialog v-else-if="kind === 'note'" @close="close" />
</template>
