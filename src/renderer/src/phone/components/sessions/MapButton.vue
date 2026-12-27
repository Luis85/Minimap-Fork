<script setup lang="ts">
/**
 * Der Weg zur Mindmap im Kopf (remote-control/274): Er steht nur da, wenn einer dieser Chats zu einem Gespräch aus mehreren
 * gehört. Gehören sie zu mehreren Gesprächen, zeigt ein Tipp sie zur Wahl.
 */
import UButton from '@nuxt/ui/components/Button.vue'
import { Network } from '@lucide/vue'
import { computed, ref } from 'vue'
import type { RemoteRow } from '../../../../../shared/remote'
import { useRemoteText } from '../../composables/use-remote-text'
import { mapsOf } from '../../sessions/tree'
import BottomSheet from '../frame/BottomSheet.vue'
import RowButton from '../ui/RowButton.vue'

const props = defineProps<{
  chats: readonly string[] | undefined
  /** Die Liste der Chats; aus ihr ergeben sich die Gespräche. */
  rows: readonly RemoteRow[] | undefined
}>()
/** Die Mindmap, bei diesem Chat. */
const emit = defineEmits<{ open: [at: RemoteRow] }>()
const t = useRemoteText()
const maps = computed(() => mapsOf(props.rows ?? [], props.chats ?? []))
const only = computed(() => (maps.value.length === 1 ? maps.value[0] : undefined))
const chooses = ref(false)
function open(): void {
  if (only.value) emit('open', only.value.at)
  else chooses.value = true
}
</script>

<template>
  <UButton
    v-if="maps.length"
    data-slot="map-button"
    square
    :icon="Network"
    color="neutral"
    variant="ghost"
    :aria-label="only ? t.tree.show(only.tree.members.length) : t.tree.choose"
    :aria-haspopup="only ? undefined : 'dialog'"
    @click="open"
  />
  <BottomSheet v-if="chooses" :title="t.tree.choose" @close="chooses = false">
    <div class="px-1">
      <RowButton
        v-for="{ at, tree } in maps"
        :key="tree.root.id"
        :title="tree.root.title"
        :icon="Network"
        @click="$emit('open', at)"
        >{{ t.tree.chats(tree.members.length) }}</RowButton
      >
    </div>
  </BottomSheet>
</template>
