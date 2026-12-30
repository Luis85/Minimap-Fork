<script setup lang="ts">
/** Ein Check des Projekts am Pull Request, zum Aufklappen mit dem Ende seiner Ausgabe (checks/06). */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed } from 'vue'
import type { ProjectCheckView } from '../../../../../shared/pull-request-view'
import CheckParts from '../../../components/pull-requests/CheckParts.vue'
import { usePrMessages } from '../../../composables/use-pr-messages'
import { durationWord } from '../../../costs/format'
import { useRemoteText } from '../../composables/use-remote-text'
import { tagLine } from '../../pulls/pull-checks'
import { checkDetail, checkWord, judgedBy } from '../../../pull-requests/project-checks'

const props = defineProps<{
  check: ProjectCheckView
  /** Ein eigener lässt sich gerade nicht ändern. */
  locked?: boolean
}>()
defineEmits<{ change: []; remove: [] }>()
const messages = usePrMessages()
const t = useRemoteText()
const words = computed(() => messages.value.prChecks.local)
const failed = computed(() => props.check.state === 'failed' || props.check.state === 'broken')
const detail = computed(() => {
  const { manual, state } = props.check
  if (!manual || state !== 'held') return checkDetail(props.check, words.value)
  // „Einstellungen“ zeigt am Handy nur die Checks des Projekts (checks/23).
  return props.check.own ? t.value.pulls.checks.judge : t.value.checks.judge.where
})
const facts = computed(() => {
  const { because, commit, ms, manual, remote } = props.check
  const checked = commit && (because === 'commit' ? words.value.older(commit) : words.value.commit(commit))
  return [
    props.check.touches && words.value.touches,
    remote !== undefined && words.value.elsewhere,
    checked,
    judgedBy(props.check, words.value),
    !manual && ms !== undefined && durationWord(ms),
    tagLine(props.check)
  ]
    .filter(Boolean)
    .join(' · ')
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
      <span :class="{ 'text-error': failed }">{{ checkWord(check, words) }}</span>
    </summary>
    <p v-if="check.does" class="wrap-anywhere">
      <small class="block text-muted">{{ t.pulls.checks.value[check.does.kind] }}</small>
      <code>{{ check.does.value }}</code>
    </p>
    <p v-if="detail">{{ detail }}</p>
    <CheckParts v-if="check.parts" :parts="check.parts" :title="check.title" />
    <div v-if="check.edit" class="flex gap-2 pb-3">
      <UButton
        color="neutral"
        variant="outline"
        :disabled="locked"
        :aria-label="t.pulls.checks.changeOne(check.title)"
        @click="$emit('change')"
        >{{ t.pulls.checks.change }}</UButton
      >
      <UButton
        color="error"
        variant="outline"
        :disabled="locked"
        :aria-label="t.pulls.checks.removeOne(check.title)"
        @click="$emit('remove')"
        >{{ t.pulls.checks.remove }}</UButton
      >
    </div>
  </details>
</template>
