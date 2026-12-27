<script setup lang="ts">
/** Ein Bericht in der Liste: sein Titel, wann er zuletzt neu war, und bei mehreren Projekten seines. */
import { FileText } from '@lucide/vue'
import { computed, useTemplateRef } from 'vue'
import type { RemotePageRow } from '../../../../../shared/remote/page-row'
import { useRemoteText } from '../../composables/use-remote-text'
import { useRowFocus } from '../../composables/use-view-focus'
import RowButton from '../ui/RowButton.vue'
import PageTime from './PageTime.vue'

const props = defineProps<{ page: RemotePageRow; showsProject: boolean }>()
defineEmits<{ open: [] }>()
const t = useRemoteText()
const row = useTemplateRef<{ $el: HTMLElement }>('row')
useRowFocus(
  computed(() => row.value?.$el ?? null),
  () => props.page.id
)
</script>

<template>
  <RowButton ref="row" :title="page.title || t.reports.purpose.report" :icon="FileText" @click="$emit('open')">
    <PageTime :page="page" /><span v-if="showsProject">{{ page.project }}</span>
  </RowButton>
</template>
