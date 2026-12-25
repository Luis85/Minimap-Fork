<script setup lang="ts">
/**
 * VERSUCH (oberflaechen-architektur/12, wird verworfen): der Platz für eine Ansicht nach Typ und Inhalt. Die Ansicht
 * selbst zeichnet `ViewStage.vue` und hängt sie hierher; ihr Aufbau hängt darum nicht an diesem Platz.
 */
import { onBeforeUnmount, useTemplateRef, watch } from 'vue'
import type { SeatRegion } from '../../frame/staged-view'
import { useViewSeatsStore } from '../../stores/view-seats'

const props = withDefaults(
  defineProps<{ type: string; id: string | undefined; region: SeatRegion; shown?: boolean; active?: boolean }>(),
  { shown: true, active: false }
)
const seats = useViewSeatsStore()
const element = useTemplateRef<HTMLElement>('element')
const host = Symbol('ViewHost')
let offered: string | undefined

function withdraw(): void {
  if (offered) seats.offer(offered, host, undefined)
  offered = undefined
}

watch(
  [element, () => props.type, () => props.id, () => props.region, () => props.shown, () => props.active],
  ([seat]) => {
    const key = props.id && props.shown && seat ? `${props.type}:${props.id}` : undefined
    if (offered !== key) withdraw()
    if (!key || !seat) return
    offered = key
    seats.offer(key, host, { element: seat, region: props.region, active: props.active })
  },
  { immediate: true, flush: 'post' }
)
onBeforeUnmount(withdraw)
</script>

<template>
  <div ref="element"><slot /></div>
</template>
