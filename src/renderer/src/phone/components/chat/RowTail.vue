<script setup lang="ts">
/** Was nach einer Zeile des Verlaufs steht: die Zweige ab hier, die Karten der Berichte und das Zeichen ohne Antwort darüber. */
import type { RemoteRow } from '../../../../../shared/remote'
import type { RemotePageRow } from '../../../../../shared/remote/page-row'
import BranchRows from './BranchRows.vue'
import PageCard from './PageCard.vue'
import PageMark from './PageMark.vue'

defineProps<{
  branches: RemoteRow[] | undefined
  cards: readonly RemotePageRow[] | undefined
  pages: readonly RemotePageRow[] | undefined
  /** Die Zeile, nach der es steht. */
  place: number
}>()
defineEmits<{ open: [row: RemoteRow] }>()
</script>

<template>
  <BranchRows v-if="branches" :rows="branches" @open="$emit('open', $event)" />
  <PageCard v-for="page in cards" :key="page.id" :page="page" />
  <PageMark v-if="pages" :pages="pages" :place="place" />
</template>
