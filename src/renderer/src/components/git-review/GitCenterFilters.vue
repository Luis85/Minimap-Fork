<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import * as v from 'valibot'
import { historyScope, repositoryScope, type HistoryScope } from '../../../../shared/git/explore'
import { useMessages } from '../../composables/use-i18n'
const props = defineProps<{ scope: HistoryScope; refs: string[] }>()
const emit = defineEmits<{ apply: [value: HistoryScope]; compare: [] }>()
const messages = useMessages()
const c = computed(() => messages.value.gitCenter)
const draft = ref({ ...props.scope })
const jump = ref('')
const invalid = ref(false)
watch(
  () => props.scope,
  (value) => {
    draft.value = { ...value }
    invalid.value = false
  }
)
function apply(value: HistoryScope) {
  invalid.value = !v.is(historyScope, value) || !!(value.since && value.until && value.since > value.until)
  if (!invalid.value) emit('apply', { ...value })
}
function changeRef(event: Event) {
  if (event.target instanceof HTMLSelectElement) apply({ ...props.scope, ref: event.target.value })
}
function go() {
  const value = jump.value.trim().toLowerCase()
  if (!/^[a-f0-9]{7,64}$/.test(value)) {
    invalid.value = true
    return
  }
  apply({ ...repositoryScope(), ref: value })
  jump.value = ''
}
const active = computed(() =>
  [props.scope.author, props.scope.subject, props.scope.path, props.scope.since, props.scope.until]
    .filter(Boolean)
    .join(' · ')
)
const extra = computed(
  () => props.scope.ref !== 'all' && props.scope.ref !== 'HEAD' && !props.refs.includes(props.scope.ref)
)
</script>
<template>
  <div class="filters">
    <button v-if="scope.skip" class="button small" @click="apply(scope)">
      {{ c.latest }} · {{ c.skipped(scope.skip) }}
    </button>
    <div class="line">
      <select :aria-label="c.view" :value="scope.ref" @change="changeRef">
        <option value="all">{{ c.all }}</option>
        <option value="HEAD">{{ c.head }}</option>
        <option v-if="extra" :value="scope.ref">{{ scope.ref }}</option>
        <option v-for="name in refs" :key="name" :value="name">{{ name.slice(5) }}</option>
      </select>
      <button class="button small" @click="emit('compare')">{{ c.compare }}</button>
    </div>
    <details>
      <summary>{{ c.filter }} <small v-if="active">{{ active }}</small></summary>
      <form class="line" @submit.prevent="go">
        <input v-model="jump" :aria-label="c.jump" :placeholder="c.jump" required /><button class="button small">
          {{ c.go }}
        </button>
      </form>
      <form @submit.prevent="apply(draft)">
        <input v-model="draft.author" :placeholder="c.author" :aria-label="c.author" />
        <input v-model="draft.subject" :placeholder="c.subject" :aria-label="c.subject" />
        <input v-model="draft.path" :placeholder="c.path" :aria-label="c.path" />
        <label>{{ c.since }} <input type="date" v-model="draft.since" /></label>
        <label>{{ c.until }} <input type="date" v-model="draft.until" /></label>
        <div class="line">
          <button class="button small">{{ c.apply }}</button
          ><button type="button" class="button small" @click="apply(repositoryScope())">{{ c.clear }}</button>
        </div>
      </form>
      <p v-if="invalid" role="alert">{{ c.invalid }}</p>
    </details>
    <label
      ><input
        type="checkbox"
        :checked="scope.firstParent"
        @change="apply({ ...scope, firstParent: !scope.firstParent })"
      />{{ messages.gitBar.history.firstParent }}</label
    >
  </div>
</template>
<style scoped>
.filters {
  padding: 8px 12px 0;
}
.line,
label {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
input:not([type='checkbox']),
select {
  flex: 1;
  min-width: 72px;
  width: 100%;
  border: 1px solid var(--field-line);
  background: var(--inset);
  color: var(--text);
  border-radius: var(--radius-s);
  padding: 5px;
  font: inherit;
}
form {
  display: grid;
  gap: 6px;
  margin-block: 8px;
}
.filters summary,
.filters label {
  padding: 6px 0;
  border: 0;
  color: var(--muted);
}
</style>
