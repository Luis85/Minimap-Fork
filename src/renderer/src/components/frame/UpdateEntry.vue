<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, ref, useTemplateRef, watch } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useUpdatesStore } from '../../stores/updates'

defineOptions({ inheritAttrs: false })
const emit = defineEmits<{ retry: [] }>()
const entry = useTemplateRef('entry')
const UpdateDetails = defineAsyncComponent(() => import('../dialogs/UpdateDetails.vue'))
const updates = useUpdatesStore()
const t = useMessages()
const open = ref(false)
async function showDetails() {
  await updates.refresh()
  open.value = updates.visible
}
async function close() {
  open.value = false
  await nextTick()
  if (document.activeElement === document.body) entry.value?.focus()
}

function retry() {
  open.value = false
  emit('retry')
  void updates.check()
}

watch(
  () => updates.visible,
  (visible) => {
    if (!visible) open.value = false
  }
)
const label = computed(() => {
  const words = t.value.dialogs.updates
  const state = updates.state
  if (state.status === 'ready') return words.entryReady(state.release.version)
  if (state.status === 'notice') return words.entryNotice(state.release.version)
  return state.status === 'cached' ? words.entryCached : words.entryFailed
})
</script>
<template>
  <button
    v-if="updates.visible"
    ref="entry"
    v-bind="$attrs"
    type="button"
    class="button quiet update-entry"
    aria-haspopup="dialog"
    :title="label"
    @click="showDetails"
  >
    {{ label }}
  </button>
  <Teleport to="body"><UpdateDetails v-if="open && updates.visible" @close="close" @retry="retry" /></Teleport>
</template>
<style scoped>
.update-entry {
  align-self: center;
  max-inline-size: min(32vw, 26rem);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
