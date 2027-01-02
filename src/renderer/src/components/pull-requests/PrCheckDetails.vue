<script setup lang="ts">
/** Ein aufgeklappter Check: warum er noch nicht zählt, was sein Lauf ergab, und die Wege zu Check und Lauf. */
import { computed, shallowRef, watch } from 'vue'
import { api } from '../../app/api'
import { useInvestigation } from '../../composables/use-investigation'
import { usePrMessages } from '../../composables/use-pr-messages'
import { requestClient } from '../../pull-requests/client'
import { checkDetail } from '../../pull-requests/project-checks'
import { usePullRequestsStore } from '../../stores/pull-requests'
import { useViewStore } from '../../stores/view'
import type { CheckOutcome, ProjectCheck } from '../../../../shared/pr-checks'
import CheckParts from './CheckParts.vue'

const props = defineProps<{ check: ProjectCheck }>()
const store = usePullRequestsStore()
const view = useViewStore()
const durations = useInvestigation()
const messages = usePrMessages()
const words = computed(() => messages.value.prChecks.local)
const outcome = shallowRef<CheckOutcome>()
const unread = shallowRef(false)
const detail = computed(() => checkDetail(props.check, words.value))
const waits = computed(() => props.check.state === 'approval')
/** Öffnen lässt sich nur ein Lauf, den dieser Ordner führt. */
const run = computed(() => (outcome.value?.here ? props.check.run : undefined))

let latest = 0
async function load(id: string, asked: string) {
  const mine = ++latest
  const answer = await requestClient(api)
    .checkOutcome({ id, run: asked })
    .catch(() => ({ reason: 'unavailable' as const }))
  if (mine !== latest) return
  unread.value = 'reason' in answer
  outcome.value = 'value' in answer ? answer.value : undefined
}
watch(
  () => [props.check.run, props.check.state, props.check.durationMs] as const,
  ([asked]) => {
    if (asked !== undefined && store.id) void load(store.id, asked)
  },
  { immediate: true }
)
</script>
<template>
  <div class="more">
    <p v-if="detail">{{ detail }}</p>
    <CheckParts v-if="outcome" :parts="outcome.parts" :title="check.title" />
    <p v-else-if="unread" role="alert">{{ words.notRead }}</p>
    <div class="pr-row">
      <button
        v-if="check.file"
        type="button"
        :class="['button', { primary: waits }]"
        @click="view.navigate({ type: 'workflows', definition: check.file })"
      >
        {{ waits ? words.review : words.openCheck }}
      </button>
      <button v-if="run" type="button" class="button" @click="view.navigate({ type: 'workflows', run })">
        {{ words.openRun }}
      </button>
      <button
        v-if="check.run && durations.available('checkDurations')"
        type="button"
        class="button"
        @click="durations.open('checkDurations', check.name)"
      >
        {{ words.durations }}
      </button>
    </div>
  </div>
</template>
<style scoped>
.more {
  padding: 0 0 12px;
}
</style>
