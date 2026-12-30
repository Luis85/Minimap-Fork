<script setup lang="ts">
/**
 * Das kleine Dateizeichen am Ende eines Auftrags (remote-control/254): Es öffnet, was der Agent darin anlegte oder
 * änderte. Bei mehreren steht die Anzahl dabei, und ein Tipp zeigt sie zur Wahl.
 */
import UButton from '@nuxt/ui/components/Button.vue'
import { FileText } from '@lucide/vue'
import { computed, ref, useTemplateRef } from 'vue'
import type { RemotePageRow } from '../../../../../shared/remote/page-row'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import { useRowFocus } from '../../composables/use-view-focus'
import BottomSheet from '../frame/BottomSheet.vue'
import MadePages from '../pages/MadePages.vue'

const props = defineProps<{
  /** Mindestens eine; nur, was sich hier öffnen lässt. */
  pages: readonly RemotePageRow[]
  /** Die Zeile des Verlaufs, unter der es steht. */
  place: number
}>()
const t = useRemoteText()
const { navigation } = usePhone()
const row = computed(() => `mark ${props.place}`)
const button = useTemplateRef<{ $el: HTMLElement }>('button')
useRowFocus(
  computed(() => button.value?.$el ?? null),
  () => row.value
)
const chooses = ref(false)
const only = computed(() => (props.pages.length === 1 ? props.pages[0] : undefined))
const label = computed(() => {
  const { purpose, openOne, several } = t.value.reports
  return only.value ? openOne(purpose[only.value.purpose], only.value.title) : several(props.pages.length)
})
function open(): void {
  if (only.value) navigation.openPage(only.value, row.value)
  else chooses.value = true
}
</script>

<template>
  <UButton
    ref="button"
    data-slot="page-mark"
    class="min-w-11 justify-center px-2 text-xs text-muted tabular-nums"
    :icon="FileText"
    color="neutral"
    variant="ghost"
    :ui="{ leadingIcon: 'size-4' }"
    :aria-label="label"
    :aria-haspopup="only ? undefined : 'dialog'"
    @click="open"
    ><template v-if="!only" #default>{{ pages.length }}</template></UButton
  >
  <BottomSheet v-if="chooses" :title="t.reports.made" @close="chooses = false">
    <div class="px-4"><MadePages :pages="pages" :row-of="() => row" /></div>
  </BottomSheet>
</template>
