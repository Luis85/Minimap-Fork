<script setup lang="ts">
/**
 * VERSUCH (oberflaechen-architektur/12, wird verworfen): zeichnet jede Ansicht, die montiert bleibt, genau einmal und
 * hängt sie an ihren besten Platz (`ViewHost.vue`). Ohne Platz bleibt sie hier geparkt. Kennt nur das Register.
 */
import { stagedViews } from '../../plugins/staged-views'
import type { StagedView, ViewPlace } from '../../frame/staged-view'
import { useViewSeatsStore } from '../../stores/view-seats'

const seats = useViewSeatsStore()
for (const view of stagedViews) view.follow?.()

function placeOf(view: StagedView, id: string): ViewPlace {
  const seat = seats.seatOf(`${view.type}:${id}`)
  return { region: seat?.region, element: seat?.element, active: seat?.active ?? false }
}
</script>

<template>
  <div class="parking" inert>
    <template v-for="view in stagedViews" :key="view.type">
      <Teleport
        v-for="{ id, build } in view.kept()"
        :key="`${id}#${build ?? 0}`"
        :to="placeOf(view, id).element"
        :disabled="!placeOf(view, id).element"
      >
        <component :is="view.component" :id="id" :place="placeOf(view, id)" />
      </Teleport>
    </template>
  </div>
</template>

<style scoped>
.parking {
  position: absolute;
  width: 0;
  height: 0;
  overflow: hidden;
  visibility: hidden;
}
</style>
