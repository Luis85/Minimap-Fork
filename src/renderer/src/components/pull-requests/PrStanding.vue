<script setup lang="ts">
/** Der Stand der Plattform zu einem Pull Request: ob er noch lädt, warum er fehlt und wo der Rechner abweicht. */
import { computed } from 'vue'
import { usePrMessages } from '../../composables/use-pr-messages'
import type { PrReason } from '../../../../shared/pull-requests'
import { usePullRequestsStore } from '../../stores/pull-requests'

defineProps<{ problem: PrReason | undefined; apart: string | undefined }>()
const store = usePullRequestsStore()
const t = usePrMessages()
const m = computed(() => t.value.pullRequests)
</script>
<template>
  <div v-if="store.inspecting" class="pr-row">
    <span role="status">{{ m.loading }}</span>
    <button class="button" @click="store.cancelInspection()">{{ m.cancel }}</button>
  </div>
  <p v-if="problem" class="pr-warning" role="alert">{{ m.errors[problem] }}</p>
  <p v-if="apart" class="pr-muted pr-apart" role="status">{{ apart }}</p>
</template>
