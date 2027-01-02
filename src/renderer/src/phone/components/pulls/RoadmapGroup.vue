<script setup lang="ts">
/** Ein Zeitabschnitt der Roadmap, mit der zunächst geschlossenen Gruppe „Nicht geplant“. */
import { ChevronRight } from '@lucide/vue'
import { ref, useId } from 'vue'
import type { Roadmap } from '../../api/roadmap'
import { useRemoteText } from '../../composables/use-remote-text'
import GroupTitle from '../ui/GroupTitle.vue'
import RoadmapRow from './RoadmapRow.vue'

type Section = Roadmap['sections'][number]
defineProps<{ section: Section }>()
defineEmits<{ open: [item: Section['undertakings'][number], trigger: HTMLElement] }>()
const t = useRemoteText()
const unfolded = ref(false)
const id = useId()
</script>

<template>
  <section :aria-label="t.pulls.roadmap.sections[section.horizon]">
    <GroupTitle v-if="section.horizon !== 'not'">{{ t.pulls.roadmap.sections[section.horizon] }}</GroupTitle>
    <h2 v-else class="m-0 mt-4">
      <button
        type="button"
        class="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-lg border-0 bg-transparent px-3 text-left text-sm font-semibold text-muted focus-visible:-outline-offset-2"
        :aria-expanded="unfolded"
        :aria-controls="unfolded ? id : undefined"
        @click="unfolded = !unfolded"
      >
        {{ t.pulls.roadmap.sections.not }} · {{ section.undertakings.length }}
        <ChevronRight class="size-5 flex-none" :class="{ 'rotate-90': unfolded }" aria-hidden="true" />
      </button>
    </h2>
    <div v-if="section.horizon !== 'not' || unfolded" :id="section.horizon === 'not' ? id : undefined">
      <RoadmapRow
        v-for="(item, index) in section.undertakings"
        :key="`${item.title}:${index}`"
        :item="item"
        @open="$emit('open', item, $event)"
      />
    </div>
  </section>
</template>
