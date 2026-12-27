<script setup lang="ts">
/** Was der Agent dieses Chats angelegt hat (remote-control/255): die zuletzt geänderten, auf einen Tipp alle. */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed, ref } from 'vue'
import type { RemotePageRow } from '../../../../../shared/remote/page-row'
import { useRemoteText } from '../../composables/use-remote-text'
import { useReturnRow } from '../../composables/use-view-focus'
import MadePages from '../pages/MadePages.vue'

const MOST = 5
const props = defineProps<{ pages: readonly RemotePageRow[] }>()
const t = useRemoteText()
const rowOf = ({ id }: RemotePageRow): string => `made ${id}`
/** Kommt man von einem der älteren zurück, stehen sie noch da. */
const back = useReturnRow()
const all = ref(props.pages.slice(MOST).some((page) => rowOf(page) === back))
const shown = computed(() => (all.value ? props.pages : props.pages.slice(0, MOST)))
</script>

<template>
  <section :aria-label="t.reports.made" class="border-t border-default py-2.5">
    <h3 class="m-0 text-xs font-medium text-muted">{{ t.reports.made }}</h3>
    <MadePages :pages="shown" :row-of="rowOf" />
    <UButton v-if="shown.length < pages.length" color="neutral" variant="ghost" block @click="all = true">
      {{ t.reports.all(pages.length) }}
    </UButton>
  </section>
</template>
