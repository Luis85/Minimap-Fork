<script setup lang="ts">
/** Ein Check des Projekts am Pull Request, zum Aufklappen mit dem Ende seiner Ausgabe (checks/06). */
import { computed } from 'vue'
import type { ProjectCheckView } from '../../../../../shared/pull-request-view'
import CheckParts from '../../../components/pull-requests/CheckParts.vue'
import { usePrMessages } from '../../../composables/use-pr-messages'
import { durationWord } from '../../../costs/format'
import { checkDetail } from '../../../pull-requests/project-checks'

const props = defineProps<{ check: ProjectCheckView }>()
const messages = usePrMessages()
const words = computed(() => messages.value.prChecks.local)
const failed = computed(() => props.check.state === 'failed' || props.check.state === 'broken')
const detail = computed(() => checkDetail(props.check, words.value))
const facts = computed(() => {
  const { because, commit, ms } = props.check
  const checked = commit && (because === 'commit' ? words.value.older(commit) : words.value.commit(commit))
  return [checked, ms !== undefined && durationWord(ms)].filter(Boolean).join(' · ')
})
</script>

<template>
  <details>
    <summary class="flex min-h-11 items-baseline justify-between gap-3 py-2.5">
      <span class="min-w-0 wrap-anywhere"
        >{{ check.title || words.unreadable
        }}<small v-if="check.required" class="text-muted">{{ ` · ${messages.prChecks.required}` }}</small>
        <small v-if="facts" class="block text-muted">{{ facts }}</small></span
      >
      <span :class="{ 'text-error': failed }">{{ words.states[check.state] }}</span>
    </summary>
    <p v-if="detail">{{ detail }}</p>
    <CheckParts v-if="check.parts" :parts="check.parts" :title="check.title" />
  </details>
</template>
