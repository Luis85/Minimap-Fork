<script setup lang="ts">
/** Ein Bericht in der Liste: sein Titel, wann er zuletzt neu war, dazu seine Art oder bei mehreren Projekten seines. */
import { FileText } from '@lucide/vue'
import { computed, useTemplateRef } from 'vue'
import type { RemotePageRow } from '../../../../../shared/remote/page-row'
import { useRemoteText } from '../../composables/use-remote-text'
import { useRowFocus } from '../../composables/use-view-focus'
import RowButton from '../ui/RowButton.vue'
import PageTime from './PageTime.vue'

const props = defineProps<{
  page: RemotePageRow
  showsProject?: boolean
  showsKind?: boolean
  /** Die Kennung der Zeile, wo derselbe Bericht noch an anderer Stelle steht. */
  row?: string
}>()
defineEmits<{ open: [] }>()
const t = useRemoteText()
const button = useTemplateRef<{ $el: HTMLElement }>('button')
useRowFocus(
  computed(() => button.value?.$el ?? null),
  () => props.row ?? props.page.id
)
</script>

<template>
  <RowButton ref="button" :title="page.title || t.reports.purpose.report" :icon="FileText" @click="$emit('open')">
    <span v-if="showsKind">{{ t.reports.purpose[page.purpose] }}</span>
    <PageTime :page="page" /><span v-if="showsProject">{{ page.project }}</span>
  </RowButton>
</template>
