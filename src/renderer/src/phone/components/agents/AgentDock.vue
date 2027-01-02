<script setup lang="ts">
/** Der untere Rand des Formulars: speichern, eine Rückfrage dazu oder die gespeicherte Fassung freigeben. */
import UButton from '@nuxt/ui/components/Button.vue'
import { ref } from 'vue'
import { useRemoteText } from '../../composables/use-remote-text'
import ScreenDock from '../frame/ScreenDock.vue'
import ConfirmDock from '../sessions/ConfirmDock.vue'

defineProps<{
  allowed: boolean
  /** Es gibt etwas zu speichern. */
  changed: boolean
  /** Die gespeicherte Fassung wartet auf ihre Freigabe. */
  waits: boolean
  /** Der Rechner verlangt ein Ja zu diesen Rechten. */
  widens: string | undefined
  locked: boolean
}>()
const emit = defineEmits<{ save: [confirmed: boolean]; discard: []; keep: []; approve: []; device: [] }>()
const t = useRemoteText()
/** Eine Freigabe gilt sofort, auch für Aufträge, die schon warten. */
const approving = ref(false)
function approve(): void {
  approving.value = false
  emit('approve')
}
</script>

<template>
  <ScreenDock v-if="!allowed">
    <p>{{ t.noRight }}</p>
    <UButton color="neutral" variant="outline" @click="$emit('device')">{{ t.toDevice }}</UButton>
  </ScreenDock>
  <ConfirmDock
    v-else-if="widens"
    :question="t.agents.widens(widens)"
    :action="t.agents.widen"
    :locked="locked"
    @confirm="$emit('save', true)"
    @cancel="$emit('keep')"
  />
  <ScreenDock v-else-if="changed" choice>
    <UButton class="flex-1" color="neutral" variant="outline" :disabled="locked" @click="$emit('discard')">{{
      t.cancel
    }}</UButton>
    <UButton class="flex-1" :disabled="locked" @click="$emit('save', false)">{{ t.agents.save }}</UButton>
  </ScreenDock>
  <ConfirmDock
    v-else-if="waits && approving"
    :question="t.agents.confirmApprove"
    :action="t.agents.approve"
    :locked="locked"
    @confirm="approve"
    @cancel="approving = false"
  />
  <ScreenDock v-else-if="waits" choice>
    <UButton class="flex-1" :disabled="locked" @click="approving = true">{{ t.agents.approve }}</UButton>
  </ScreenDock>
</template>
