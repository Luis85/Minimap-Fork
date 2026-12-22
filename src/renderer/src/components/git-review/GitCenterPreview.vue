<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import type { Inspection } from '../../../../shared/git/explore'
import { api } from '../../app/api'
import { useOpenFile } from '../../composables/use-open-file'
import { useMessages } from '../../composables/use-i18n'
import { reportError } from '../../errors/report-error'
import { latest } from '../../util/latest'
const props = defineProps<{ query: Inspection }>()
const openFile = useOpenFile()
const emit = defineEmits<{ open: [path: string] }>()
const messages = useMessages()
const c = computed(() => messages.value.gitCenter)
const result = shallowRef<Awaited<ReturnType<typeof api.gitBar.inspect>>>()
const filter = ref('')
const next = latest()
async function load() {
  const current = next()
  result.value = undefined
  try {
    const answer = await api.gitBar.inspect({ ...props.query })
    if (current()) result.value = answer
  } catch (error) {
    if (!current()) return
    reportError('Git-Vorschau lesen', error)
    result.value = { ok: false, reason: 'git' }
  }
}
watch(() => JSON.stringify(props.query), load, { immediate: true })
const text = computed(() => (result.value?.ok ? result.value.text : ''))
const paths = computed(() =>
  text.value.split('\0').filter((path) => path && path.toLowerCase().includes(filter.value.toLowerCase()))
)
const isList = computed(() => props.query.kind === 'tree' || props.query.kind === 'ignored')
const lines = computed(() =>
  text.value
    .split('\n')
    .map((line) => ({ line, tone: line.startsWith('+++') || line.startsWith('---') ? 'file' : line[0] }))
)
const error = computed(() =>
  props.query.kind === 'mergeBase' ? c.value.mergeBase + ' · ' + c.value.notAvailable : c.value.notAvailable
)
const content = computed(() => text.value || (props.query.kind === 'compare' ? c.value.noChanges : c.value.emptyResult))
const comparison = computed(() => props.query.kind === 'compare' && !!text.value)
const truncated = computed(() => result.value?.ok && result.value.truncated)
</script>
<template>
  <p v-if="!result" role="status">{{ messages.gitBar.loading }}</p>
  <p v-else-if="!result.ok" role="alert">
    {{ error }}
    <button class="button small" @click="load">{{ messages.gitBar.retry }}</button>
  </p>
  <small v-else-if="query.kind === 'mergeBase'" class="ancestor">{{ c.mergeBase }} · {{ text }}</small>
  <div v-else-if="isList" class="paths">
    <input
      type="search"
      v-model="filter"
      :aria-label="c.filterPaths"
      :placeholder="c.filterPaths"
      class="git-mono-input"
    />
    <p v-if="!paths.length">{{ c.emptyResult }}</p>
    <button
      v-for="path in paths"
      :key="path"
      class="row"
      :disabled="query.kind === 'ignored'"
      @click="emit('open', path)"
    >
      {{ path }}
    </button>
  </div>
  <pre
    v-else-if="comparison"
    tabindex="0"
    :aria-label="c.compare"
  ><span v-for="(row,i) in lines" :key="i" :data-tone="row.tone">{{row.line+'\n'}}</span></pre>
  <pre v-else tabindex="0" :aria-label="c.file">{{ content }}</pre>
  <button v-if="result?.ok && result.entry" class="button small" @click="openFile(result.entry)">{{ c.edit }}</button>
  <p v-if="truncated" role="status">{{ c.truncated }}</p>
</template>
<style scoped>
.paths,
pre {
  min-height: 0;
  flex: 1;
  overflow: auto;
}
.ancestor,
pre,
p {
  padding: 8px 12px;
  margin: 0;
}
pre {
  font: var(--text-s)/1.6 var(--mono);
  tab-size: 4;
  user-select: text;
}
[data-tone='+'] {
  color: var(--green);
}
[data-tone='-'] {
  color: var(--red);
}
[data-tone='file'] {
  font-weight: 600;
}
.paths input {
  position: sticky;
  top: 0;
}
</style>
