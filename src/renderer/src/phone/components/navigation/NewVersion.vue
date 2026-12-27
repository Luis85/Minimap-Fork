<script setup lang="ts">
/**
 * Der Rechner liefert inzwischen eine neuere Fassung dieser Seite (remote-control/123): ein Tipp lädt sie, von selbst
 * geschieht das nie. Geschlossen kommt der Hinweis erst mit der nächsten Fassung wieder.
 */
import UButton from '@nuxt/ui/components/Button.vue'
import { RefreshCw } from '@lucide/vue'
import { computed, ref, watch } from 'vue'
import { useConnection } from '../../composables/use-connection'
import { useAttached } from '../../composables/use-images'
import { useRemoteText } from '../../composables/use-remote-text'
import TopAlert from '../frame/TopAlert.vue'

const { newer, writing, online } = useConnection()
const t = useRemoteText()
const attached = useAttached()
const closed = ref<string>()
/** Der erste Tipp fand Anhänge; erst der zweite lädt. */
const warned = ref(false)
watch(newer, () => (warned.value = false))
const loses = computed(() => warned.value && attached())
const text = computed(() => {
  if (!newer.value || newer.value === closed.value) return undefined
  return loses.value ? t.value.update.loses : t.value.update.newer
})
function reload(): void {
  if (attached() && !warned.value) warned.value = true
  else location.reload()
}
</script>

<template>
  <TopAlert v-if="text" role="status" color="primary" :icon="RefreshCw" :title="text" @close="closed = newer">
    <UButton variant="ghost" :disabled="writing || !online" @click="reload">{{ t.update.reload }}</UButton>
  </TopAlert>
</template>
