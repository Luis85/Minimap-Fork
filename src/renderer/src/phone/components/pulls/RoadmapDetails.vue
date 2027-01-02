<script setup lang="ts">
/** Einzelheiten eines Roadmap-Vorhabens, mit derselben Spaltenanzeige für Release und Ticketbestand. */
import { ROADMAP_ENTRY } from '../../../../../shared/roadmap/parser'
import type { Roadmap } from '../../api/roadmap'
import { useRemoteText } from '../../composables/use-remote-text'
import BottomSheet from '../frame/BottomSheet.vue'
import SheetFact from '../ui/SheetFact.vue'
import SheetGroup from '../ui/SheetGroup.vue'

type Progress = Roadmap['sections'][number]['undertakings'][number]['progress']
defineProps<{
  title: string
  note: string
  facts: { title: string; text: string | null }[]
  progress?:
    | {
        title: string
        text: string | undefined
        columns?: Extract<Progress, { basis: 'release' }>['columns'] | undefined
        partial?: boolean | undefined
      }
    | undefined
}>()
defineEmits<{ close: [] }>()
const t = useRemoteText()
</script>

<template>
  <BottomSheet :title="title" :note="note" @close="$emit('close')">
    <div class="px-4 pt-3">
      <SheetGroup v-for="fact in facts" :key="fact.title" :title="fact.title">
        <p class="m-0 py-2 text-sm wrap-anywhere">{{ fact.text }}</p>
      </SheetGroup>
      <SheetGroup v-if="progress" :title="progress.title">
        <p class="m-0 py-2 text-sm text-muted">
          {{ progress.text }}
          <span v-if="progress.partial" class="block text-warning">{{ t.pulls.roadmap.partial }}</span>
        </p>
        <dl v-if="progress.columns?.length" class="m-0 divide-y divide-default">
          <SheetFact
            v-for="{ title, role, count } in progress.columns"
            :key="`${role}:${title}`"
            class="[&>dt]:min-w-0 [&>dt]:shrink [&>dt]:wrap-anywhere"
            :name="title"
            :value="String(count)"
          />
        </dl>
      </SheetGroup>
      <SheetGroup :title="t.pulls.roadmap.source">
        <code class="block py-2 text-sm wrap-anywhere">{{ ROADMAP_ENTRY }}</code>
      </SheetGroup>
    </div>
  </BottomSheet>
</template>
