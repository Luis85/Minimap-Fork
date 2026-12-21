<script setup lang="ts">
import { useMessages } from '../../composables/use-i18n'
import { usePullRequestsStore } from '../../stores/pull-requests'
import { computed } from 'vue'
const store = usePullRequestsStore()
const t = useMessages()
const m = computed(() => t.value.pullRequests)
</script>
<template>
  <section>
    <h2>{{ m.commits }}</h2>
    <template v-if="store.inspection">
      <code>{{ store.inspection.head }} → {{ store.inspection.base }}</code>
      <p>{{ store.inspection.dirty ? m.dirty : m.clean }}</p>
      <p v-for="(commit, i) in store.inspection.commits" :key="i">{{ commit }}</p>
      <h2>{{ m.changes }}</h2>
      <pre>{{ store.inspection.diff || m.emptyDiff }}</pre>
    </template>
    <p v-else>{{ m.unavailable }}</p>
  </section>
</template>
