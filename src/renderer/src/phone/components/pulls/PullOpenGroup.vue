<script setup lang="ts">
/** Eine offene Gruppe des Projekts an einer Arbeit (checks/25): ihr Ergebnis, ihre Checks und der Weg zu einem neuen. */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed } from 'vue'
import type { ProjectCheckView } from '../../../../../shared/pull-request-view'
import { usePrMessages } from '../../../composables/use-pr-messages'
import { checkWord } from '../../../pull-requests/project-checks'
import { useRemoteText } from '../../composables/use-remote-text'
import type { CheckPlace } from '../../route'
import PullProjectCheck from './PullProjectCheck.vue'

const props = defineProps<{
  group: ProjectCheckView
  checks: ProjectCheckView[]
  /** Hier lassen sich Checks anlegen. */
  changeable: boolean
  locked: boolean
  placeOf: (check: ProjectCheckView) => CheckPlace | undefined
}>()
defineEmits<{
  open: [place: CheckPlace]
  add: []
  change: [check: ProjectCheckView]
  remove: [check: ProjectCheckView]
}>()
const messages = usePrMessages()
const t = useRemoteText()
const facts = computed(() => {
  const words = t.value.pulls.checks.group
  const passed = props.checks.filter(({ state }) => state === 'passed').length
  return [
    props.checks.length ? words.progress(passed, props.checks.length) : words.none,
    props.group.required && messages.value.prChecks.required
  ]
    .filter(Boolean)
    .join(' · ')
})
</script>

<template>
  <section :data-part="group.open" class="mt-3 rounded-lg border border-default px-3 py-2">
    <h3 class="m-0 flex items-baseline justify-between gap-3 text-base font-semibold">
      <span class="min-w-0 wrap-anywhere">{{ group.title }}</span>
      <span class="font-normal" :class="{ 'text-error': group.state === 'failed' }">{{
        checkWord(group, messages.prChecks.local)
      }}</span>
    </h3>
    <p class="m-0 text-sm text-muted">{{ facts }}</p>
    <PullProjectCheck
      v-for="(check, index) in checks"
      :key="check.edit?.name ?? index"
      :check="check"
      :locked="locked"
      :place="placeOf(check)"
      @open="$emit('open', $event)"
      @change="$emit('change', check)"
      @remove="$emit('remove', check)"
    />
    <UButton
      v-if="changeable"
      class="my-2"
      color="neutral"
      variant="outline"
      :disabled="locked"
      :aria-label="t.pulls.checks.group.addTo(group.title)"
      @click="$emit('add')"
      >{{ t.pulls.checks.group.add }}</UButton
    >
  </section>
</template>
