<script setup lang="ts">
/** Arbeit unter einer Überschrift in etwas Geöffnetem: verwandte Pull Requests (320) und die eines Features (326). */
import type { RemotePull } from '../../../../../shared/remote/pulls'
import PullRow from './PullRow.vue'

defineProps<{ title: string; pulls: readonly RemotePull[] }>()
defineEmits<{ open: [pull: RemotePull] }>()
</script>

<template>
  <section class="mt-5">
    <h2 class="m-0 mb-1 text-base font-semibold text-highlighted">{{ title }}</h2>
    <div class="-mx-3"><PullRow v-for="pull in pulls" :key="pull.id" :pull="pull" @click="$emit('open', pull)" /></div>
  </section>
</template>
