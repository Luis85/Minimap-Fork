<script setup lang="ts">
/** Der rollende Inhalt. Er merkt sich seine Stelle je Ansicht; ein Gespräch beginnt am Ende. */
import { nextTick, onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'
import { here, s } from '../store'
const props = defineProps<{ atEnd?: number | string | undefined; sent?: number; section?: string }>()
const box = useTemplateRef<HTMLElement>('box')
const places = s.positions
const key = `${s.project}/${here.value.view === 'C8' ? 'C3' : here.value.view}=${here.value.id ?? ''}/${props.section ?? ''}/${here.value.evidence ?? ''}`
const toEnd = () => nextTick(() => box.value?.scrollTo({ top: box.value.scrollHeight }))
onMounted(() => {
  const place = places[key]
  if (place !== undefined) box.value?.scrollTo({ top: place })
  else if (props.atEnd !== undefined && !here.value.evidence) toEnd()
})
onBeforeUnmount(() => (places[key] = box.value?.scrollTop ?? 0))
// Wer im Chat nach oben gerollt hat, liest ungestört. Erst eigenes Senden bringt ihn wieder ans Ende (263).
watch(
  () => props.atEnd,
  () => {
    const page = box.value
    if (props.sent === undefined || !page || page.scrollHeight - page.clientHeight - page.scrollTop <= 8) void toEnd()
  }
)
watch(() => props.sent, toEnd)
</script>

<template>
  <div ref="box" class="screen-body min-h-0 flex-1 overflow-y-auto overscroll-contain"><slot /></div>
</template>
