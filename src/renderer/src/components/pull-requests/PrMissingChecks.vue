<script setup lang="ts">
/** Welche Pflicht-Checks der Freigabe und dem Merge noch fehlen (checks/06). */
import { computed } from 'vue'
import { openRequired, type ProjectCheck } from '../../../../shared/pr-checks'
import { usePrMessages } from '../../composables/use-pr-messages'

const props = defineProps<{ checks: ProjectCheck[] | undefined }>()
const messages = usePrMessages()
const words = computed(() => messages.value.prChecks.local)
const names = computed(() =>
  openRequired(props.checks)
    .map(({ title }) => title || words.value.unreadable)
    .join(', ')
)
</script>
<template>
  <p v-if="names" class="pr-warning">{{ words.missing(names) }}</p>
</template>
