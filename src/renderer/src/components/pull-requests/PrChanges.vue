<script setup lang="ts">
import { usePrMessages } from '../../composables/use-pr-messages'
import { usePullRequestsStore } from '../../stores/pull-requests'
import { computed } from 'vue'
const store = usePullRequestsStore()
const t = usePrMessages()
const m = computed(() => t.value.pullRequests)
</script>
<template>
  <section>
    <h2>{{ m.commits }}</h2>
    <template v-if="store.inspection">
      <code>{{ store.inspection.head }} → {{ store.inspection.base }}</code>
      <p v-if="!store.inspection.diffMissing">{{ store.inspection.dirty ? m.dirty : m.clean }}</p>
      <p v-for="(commit, i) in store.inspection.commits" :key="i">{{ commit }}</p>
      <h2>{{ m.changes }}</h2>
      <div v-if="store.inspection.diffMissing" class="pr-row">
        <span>{{ m.errors['no-diff'] }}</span>
        <button class="button" :disabled="store.fetching" @click="store.fetchCommits()">{{ m.fetchCommits }}</button>
      </div>
      <pre v-else>{{ store.inspection.diff || m.emptyDiff }}</pre>
    </template>
    <p v-else>{{ m.unavailable }}</p>
  </section>
</template>
