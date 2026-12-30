<script setup lang="ts">
/** Ein Teil der Checks an einer Arbeit (checks/21): die eigenen oder die des Projekts. Im Slot steht, was darunter kommt. */
import type { ProjectCheckView } from '../../../../../shared/pull-request-view'
import type { CheckPlace } from '../../route'
import PullProjectCheck from './PullProjectCheck.vue'

defineProps<{
  /** `empty`: was ohne Checks dasteht. */
  part: { key: string; title: string; note: string | undefined; checks: ProjectCheckView[]; empty: string }
  locked: boolean
  /** Wo sich ein Check öffnen lässt; ohne nirgends. */
  placeOf?: (check: ProjectCheckView) => CheckPlace | undefined
}>()
defineEmits<{ open: [place: CheckPlace]; change: [check: ProjectCheckView]; remove: [check: ProjectCheckView] }>()
</script>

<template>
  <section :data-part="part.key">
    <h3 class="mt-4 mb-0 text-base font-semibold">{{ part.title }}</h3>
    <p v-if="part.note" class="m-0 text-sm text-muted">{{ part.note }}</p>
    <p v-if="!part.checks.length" class="m-0 text-muted">{{ part.empty }}</p>
    <PullProjectCheck
      v-for="(check, index) in part.checks"
      :key="check.edit?.name ?? index"
      :check="check"
      :locked="locked"
      :place="placeOf?.(check)"
      @open="$emit('open', $event)"
      @change="$emit('change', check)"
      @remove="$emit('remove', check)"
    />
    <slot />
  </section>
</template>
