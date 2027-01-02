<script setup lang="ts">
/** Was der Agent an dieser Stelle angelegt hat. Einen Bericht öffnet ein Tipp, alles andere zeigt nur der Rechner; was
 * die Aufbewahrungsfrist entfernt hat, bleibt als Zeile ohne Titel (remote-control/256). */
import { FileText } from '@lucide/vue'
import { computed, useTemplateRef } from 'vue'
import type { RemotePageRow } from '../../../../../shared/remote/page-row'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import { useRowFocus } from '../../composables/use-view-focus'
import PageTime from '../pages/PageTime.vue'

const props = defineProps<{ page: RemotePageRow }>()
const t = useRemoteText()
const { navigation } = usePhone()
const readable = computed(() => props.page.purpose === 'report' && !props.page.gone)
useRowFocus(useTemplateRef('card'), () => props.page.id)
</script>

<template>
  <component
    :is="readable ? 'button' : 'div'"
    ref="card"
    data-slot="page-card"
    :type="readable ? 'button' : undefined"
    class="chat-link page-card"
    :class="{ still: !readable }"
    @click="readable && navigation.openPage(page)"
  >
    <FileText class="size-5 flex-none text-muted" aria-hidden="true" />
    <span class="name">
      <b>{{ page.title || t.reports.purpose[page.purpose] }}</b>
      <span class="facts">
        <span>{{ t.reports.purpose[page.purpose] }}</span>
        <PageTime v-if="readable" :page="page" />
        <span v-else>{{ page.gone ? t.reports.notKept : t.reports.onComputer }}</span>
      </span>
    </span>
  </component>
</template>

<style scoped>
.page-card {
  margin-top: 14px;
}

.still {
  cursor: default;
}

.facts {
  display: flex;
  flex-wrap: wrap;
  gap: 0 10px;
  color: var(--muted);
}
</style>
