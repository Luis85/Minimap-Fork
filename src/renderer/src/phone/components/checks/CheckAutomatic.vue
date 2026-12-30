<script setup lang="ts">
/** Ob und wann ein Check bei Pull Requests von selbst startet, und was dem im Weg steht. Pflicht sagt nur seine Datei. */
import { computed } from 'vue'
import { CHECK_STARTS, type CheckStart } from '../../../../../shared/pr-checks'
import type { RemoteCheck } from '../../../../../shared/remote/checks'
import SwitchButton from '../../../components/ui/SwitchButton.vue'
import { useRemoteText } from '../../composables/use-remote-text'

const props = defineProps<{
  check: RemoteCheck
  /** Bei welchen Ereignissen er startet oder starten soll. */
  events: readonly CheckStart[]
  locked: boolean
}>()
defineEmits<{ toggle: [on: boolean]; pick: [event: CheckStart, on: boolean] }>()
const t = useRemoteText()
const on = computed(() => props.check.automatic === 'on')
const unapproved = computed(() => !on.value && props.check.approval !== 'granted')
const hint = computed(() => {
  if (on.value) return ''
  if (unapproved.value) return t.value.checks.approveFirst
  if (!props.events.length) return t.value.checks.pickFirst
  return props.check.automatic === 'paused' ? t.value.checks.switchAgain : ''
})
</script>

<template>
  <section data-slot="automatic">
    <h2 class="mt-6 mb-1 text-sm font-semibold text-muted">{{ t.checks.atPulls }}</h2>
    <SwitchButton
      class="switch"
      :on="on"
      :label="t.checks.automatic"
      :disabled="locked || unapproved || !events.length"
      @toggle="$emit('toggle', $event)"
    />
    <p v-if="hint" class="mt-1 mb-2 text-sm">{{ hint }}</p>
    <div role="group" :aria-label="t.checks.startsOn" class="border-l border-default pl-4">
      <SwitchButton
        v-for="event in CHECK_STARTS"
        :key="event"
        class="switch"
        :on="events.includes(event)"
        :label="t.checks.starts[event]"
        :disabled="locked || unapproved"
        @toggle="$emit('pick', event, $event)"
      />
    </div>
    <p class="mt-2 mb-0 text-sm text-muted">{{ t.checks.newCommit }}</p>
    <p class="mt-1 mb-0 text-sm text-muted">{{ check.required ? t.checks.required : t.checks.optional }}</p>
  </section>
</template>

<style scoped>
.switch {
  display: flex;
  width: calc(100% + 12px);
  height: 44px;
  margin-left: -6px;
  font-size: var(--text-base);
}

.switch :deep(.word) {
  flex: 1;
  color: var(--text);
  text-align: left;
}
</style>
