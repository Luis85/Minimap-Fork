<script lang="ts">
const places = new Map<string, number>()
</script>

<script setup lang="ts">
/** Der rollende Inhalt. Er merkt sich seine Stelle je Ansicht; ein Gespräch beginnt am Ende. */
import { nextTick, onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'
import { here } from '../store'
const props = defineProps<{ atEnd?: number }>()
const box = useTemplateRef<HTMLElement>('box')
const key = `${here.value.view}=${here.value.id ?? ''}`
const toEnd = () => nextTick(() => box.value?.scrollTo({ top: box.value.scrollHeight }))
onMounted(() => {
  const place = places.get(key)
  if (place !== undefined) box.value?.scrollTo({ top: place })
  else if (props.atEnd !== undefined) toEnd()
})
onBeforeUnmount(() => places.set(key, box.value?.scrollTop ?? 0))
watch(() => props.atEnd, toEnd)
</script>

<template>
  <div ref="box" class="min-h-0 flex-1 overflow-y-auto overscroll-contain"><slot /></div>
</template>
