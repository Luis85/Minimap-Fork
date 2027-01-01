<script setup lang="ts">
/**
 * Was ein Agent angelegt hat, als Zeilen in einem Blatt (remote-control/254, 255): Einen Bericht öffnet ein Tipp, alles
 * andere zeigt nur der Rechner.
 */
import { FileText } from '@lucide/vue'
import type { RemotePageRow } from '../../../../../shared/remote/page-row'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import PageRow from './PageRow.vue'
import PageTime from './PageTime.vue'

defineProps<{
  pages: readonly RemotePageRow[]
  /** Die Zeile, zu der es vom Bericht zurückgeht. */
  rowOf: (page: RemotePageRow) => string
}>()
const t = useRemoteText()
const { navigation } = usePhone()
</script>

<template>
  <ul class="-mx-3 my-0 list-none p-0">
    <li v-for="page in pages" :key="page.id">
      <PageRow
        v-if="page.purpose === 'report'"
        :page="page"
        shows-kind
        :row="rowOf(page)"
        @open="navigation.openPage(page, rowOf(page))"
      />
      <div v-else data-slot="still-page" class="flex min-h-14 items-center gap-3 px-3 py-2">
        <FileText class="size-5 flex-none text-muted" aria-hidden="true" />
        <span class="min-w-0 flex-1">
          <span class="line-clamp-2 text-[15px] leading-snug font-semibold wrap-anywhere">{{
            page.title || t.reports.purpose[page.purpose]
          }}</span>
          <span class="mt-0.5 flex flex-wrap gap-x-2.5 text-sm text-muted">
            <span>{{ t.reports.purpose[page.purpose] }}</span>
            <PageTime :page="page" />
            <span>{{ t.reports.onComputer }}</span>
          </span>
        </span>
      </div>
    </li>
  </ul>
</template>
