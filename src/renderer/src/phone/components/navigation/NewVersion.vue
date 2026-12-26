<script setup lang="ts">
/**
 * Der Rechner liefert inzwischen eine neuere Fassung dieser Seite (remote-control/123): ein Tipp lädt sie, von selbst
 * geschieht das nie. Geschlossen kommt der Hinweis erst mit der nächsten Fassung wieder.
 */
import { computed, ref, watch } from 'vue'
import AppIcon from '../../../components/ui/AppIcon.vue'
import { useConnection } from '../../composables/use-connection'
import { useAttached } from '../../composables/use-images'
import { useRemoteText } from '../../composables/use-remote-text'
import ScreenNotice from '../frame/ScreenNotice.vue'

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
  <ScreenNotice :text="text">
    <span class="ways">
      <button type="button" class="button quiet" :disabled="writing || !online" @click="reload">
        {{ t.update.reload }}
      </button>
      <button type="button" class="button quiet" :aria-label="t.close" @click="closed = newer">
        <AppIcon name="close" />
      </button>
    </span>
  </ScreenNotice>
</template>

<style scoped>
.ways {
  display: flex;
  flex: none;
}
</style>
