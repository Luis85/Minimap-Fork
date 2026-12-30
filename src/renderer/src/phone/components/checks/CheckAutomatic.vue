<script setup lang="ts">
/** Ob ein Check bei Pull Requests von selbst startet, und was dem noch im Weg steht. Pflicht sagt nur seine Datei. */
import { computed } from 'vue'
import type { RemoteCheck } from '../../../../../shared/remote/checks'
import SwitchButton from '../../../components/ui/SwitchButton.vue'
import { useRemoteText } from '../../composables/use-remote-text'

const props = defineProps<{ check: RemoteCheck; locked: boolean }>()
defineEmits<{ toggle: [on: boolean] }>()
const t = useRemoteText()
const on = computed(() => props.check.automatic === 'on')
const obstacle = computed(() => {
  const { automatic, triggered, approval } = props.check
  if (automatic === 'on') return ''
  if (!triggered) return t.value.checks.untriggered
  if (approval !== 'granted') return t.value.checks.approveFirst
  return ''
})
const hint = computed(() => obstacle.value || (props.check.automatic === 'paused' ? t.value.checks.switchAgain : ''))
</script>

<template>
  <section data-slot="automatic">
    <h2 class="mt-6 mb-1 text-sm font-semibold text-muted">{{ t.checks.atPulls }}</h2>
    <SwitchButton
      class="switch"
      :on="on"
      :label="t.checks.automatic"
      :disabled="locked || !!obstacle"
      @toggle="$emit('toggle', $event)"
    />
    <p v-if="hint" class="mt-1 mb-0 text-sm">{{ hint }}</p>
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
