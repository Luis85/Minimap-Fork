<script setup lang="ts">
import { computed, ref } from 'vue'
import { useMessages } from '../../composables/use-i18n'
const props = defineProps<{ base: string; current: string }>()
const t = useMessages()
const labels = computed(() => t.value.files.comparison)
const start = ref(0)
const size = 60
const lines = computed(() => [props.base.split('\n'), props.current.split('\n')])
const total = computed(() => Math.max(...lines.value.map((list) => list.length)))
const excerpt = computed(() =>
  lines.value.map((list) =>
    list
      .slice(start.value, start.value + size)
      .map((text, index) => `${start.value + index + 1}  ${text}`)
      .join('\n')
  )
)
</script>
<template>
  <div class="line-controls">
    <button class="button" type="button" :disabled="start === 0" @click="start -= size">{{ labels.previous }}</button>
    <span role="status">{{ labels.lines(start + 1, Math.min(start + size, total), total) }}</span>
    <button class="button" type="button" :disabled="start + size >= total" @click="start += size">
      {{ labels.next }}
    </button>
  </div>
  <div class="comparison-columns">
    <section>
      <strong>{{ labels.base }}</strong>
      <pre class="comparison-base" tabindex="0">{{ excerpt[0] }}</pre>
    </section>
    <section>
      <strong>{{ t.files.history.current }}</strong>
      <pre class="comparison-current" tabindex="0">{{ excerpt[1] }}</pre>
    </section>
  </div>
</template>
<style scoped>
.line-controls {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  margin-block: 12px;
}
.comparison-columns {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr));
  gap: 12px;
}
section {
  min-width: 0;
}
pre {
  height: 36vh;
  overflow: auto;
  background: var(--base);
  padding: 10px;
  font: var(--text-s)/1.6 var(--mono);
}
</style>
