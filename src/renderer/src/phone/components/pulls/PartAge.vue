<script setup lang="ts">
/** Wie alt ist, was in einem Reiter dasteht. */
import { useRemoteText } from '../../composables/use-remote-text'
import AgeWord from '../ui/AgeWord.vue'

defineProps<{ ms: number | undefined }>()
const t = useRemoteText()
</script>

<template>
  <span v-if="ms !== undefined">{{ t.waits.stand }}{{ ' ' }}<AgeWord :ms="ms" /></span>
</template>
