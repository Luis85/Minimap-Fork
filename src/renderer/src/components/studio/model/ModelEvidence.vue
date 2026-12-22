<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { currentLanguage } from '../../../composables/use-i18n'
import { useStudioModelStore } from '../../../stores/studio-model'
import { modelEvidence as de } from '../../../../../shared/i18n/de/model-evidence'
import { modelEvidence as en } from '../../../../../shared/i18n/en/model-evidence'

const props = defineProps<{ environment?: string | undefined }>()
const emit = defineEmits<{ sources: [kinds: ('code' | 'docs' | 'test')[]] }>()
const store = useStudioModelStore()
const t = computed(() => ({ de, en })[currentLanguage()])
const kinds = ['code', 'test', 'docs'] as const
type ReadResult = Awaited<ReturnType<typeof store.evidence>>
type Sources = Extract<ReadResult, { sources: unknown }>['sources']
const current = ref<Sources>()
const previous = ref<Sources>()
const state = ref<'pending' | 'error'>()
let epoch = 0
watch(
  () => props.environment,
  (root, _, cleanup) => {
    if (root) {
      const registration = store.activity.start(root, 'evidenceReset')
      registration.notify()
      cleanup(registration.dispose)
    }
    epoch++
    current.value = previous.value = undefined
    state.value = undefined
  },
  { flush: 'sync', immediate: true }
)
async function check() {
  if (!props.environment || state.value === 'pending') return
  emit('sources', [])
  const request = ++epoch
  state.value = 'pending'
  try {
    const result = await store.evidence(props.environment)
    if (request !== epoch) return
    if ('reason' in result) {
      state.value = 'error'
      return
    }
    previous.value = current.value
    current.value = result.sources
    emit(
      'sources',
      result.sources.map(({ kind }) => kind)
    )
    state.value = undefined
  } catch {
    if (request === epoch) state.value = 'error'
  }
}
const rows = computed(() =>
  kinds.map((kind) => {
    const source = current.value?.find((s) => s.kind === kind)
    const old = previous.value?.find((s) => s.kind === kind)
    const change = old ? (old.revision === source?.revision ? t.value.same : t.value.changed) : t.value.found
    return { kind, source, change: previous.value ? change : '' }
  })
)
</script>
<template>
  <section class="evidence">
    <h3>{{ t.title }}</h3>
    <p>{{ t.description }}</p>
    <button type="button" class="button quiet" :disabled="!environment || state === 'pending'" @click="check">
      {{ current ? t.repeat : t.check }}
    </button>
    <p v-if="state" role="status">{{ t[state] }}</p>
    <dl v-else-if="current">
      <template v-for="{ kind, source, change } in rows" :key="kind">
        <dt>{{ t[kind] }}</dt>
        <dd v-if="source">
          <code>{{ source.path }}:{{ source.line }}</code> <span>{{ change }}</span><br /><small>{{
            source.revision
          }}</small>
        </dd>
        <dd v-else>{{ t.missing }}</dd>
      </template>
    </dl>
  </section>
</template>
<style scoped>
.evidence {
  overflow-wrap: anywhere;
}
dl {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 0.6em 1em;
}
dt {
  font-weight: 600;
}
dd {
  margin: 0;
}
</style>
