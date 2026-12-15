<script setup lang="ts">
import { computed, nextTick, onMounted, useTemplateRef, watch } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useResearchPoolStore } from '../../stores/research-pool'
import AppIcon from '../ui/AppIcon.vue'

defineEmits<{ back: [] }>()
const pool = useResearchPoolStore()
const t = useMessages()
const words = computed(() => t.value.studio.pool)
const back = useTemplateRef('back')
const kind = useTemplateRef('kind')
const add = useTemplateRef('add')
const detail = useTemplateRef('detail')
const list = useTemplateRef('list')

onMounted(() => back.value?.focus())
watch(
  () => pool.selected,
  (note, previous) => {
    if (note) detail.value?.focus()
    else if (previous) list.value?.querySelector<HTMLElement>(`[data-research-note="${previous.id}"]`)?.focus()
  },
  { flush: 'post' }
)

function start(): void {
  pool.draft = { kind: 'interview', source: '', text: '' }
  void nextTick(() => kind.value?.focus())
}

async function cancel(): Promise<void> {
  pool.draft = undefined
  if (pool.error) await pool.show()
  await nextTick()
  add.value?.focus()
}
</script>

<template>
  <section class="research" :aria-label="words.heading">
    <header>
      <button
        ref="back"
        class="icon-button"
        type="button"
        :disabled="!!pool.draft && pool.pending"
        :aria-label="words.back"
        :title="words.back"
        data-research-back
        @click="$emit('back')"
      >
        <AppIcon name="back" />
      </button>
      <h2>{{ words.heading }}</h2>
    </header>
    <div class="content">
      <form v-if="pool.draft" @submit.prevent="pool.save()" @keydown.esc.stop.prevent="!pool.pending && cancel()">
        <label
          >{{ words.kind }}
          <select ref="kind" v-model="pool.draft.kind" data-research-kind :disabled="pool.pending">
            <option v-for="(label, value) in words.kinds" :key="value" :value="value">{{ label }}</option>
          </select>
        </label>
        <label
          >{{ words.source }}
          <input v-model="pool.draft.source" type="text" data-research-source required :disabled="pool.pending" />
        </label>
        <label
          >{{ words.text }}
          <textarea v-model="pool.draft.text" data-research-text rows="6" required :disabled="pool.pending" />
        </label>
        <p class="quiet">{{ words.local }}</p>
        <p v-if="pool.error" role="alert" data-research-error>
          <strong>{{ words.writeError }}</strong> {{ words.error[pool.error] }}
        </p>
        <div class="actions">
          <button type="submit" class="button primary" :disabled="!pool.canSave" data-research-save>
            {{ pool.pending ? words.saving : words.save }}
          </button>
          <button type="button" class="button" :disabled="pool.pending" data-research-cancel @click="cancel">
            {{ words.cancel }}
          </button>
        </div>
      </form>
      <article v-else-if="pool.selected" :data-research-detail="pool.selected.id">
        <button ref="detail" class="text-button" type="button" data-research-list @click="pool.selected = undefined">
          {{ words.list }}
        </button>
        <span class="quiet">{{ words.kinds[pool.selected.kind] }}</span>
        <h3>{{ pool.selected.source }}</h3>
        <p>{{ pool.selected.text }}</p>
        <small class="quiet">{{ words.identifier }} {{ pool.selected.id }}</small>
      </article>
      <p v-else-if="pool.pending" role="status">{{ words.loading }}</p>
      <template v-else-if="pool.error">
        <p role="alert" data-research-error><strong>{{ words.readError }}</strong> {{ words.error[pool.error] }}</p>
        <button type="button" class="button" data-research-retry @click="pool.show()">{{ words.retry }}</button>
      </template>
      <template v-else>
        <template v-if="!pool.notes.length">
          <h3>{{ words.empty }}</h3>
          <p class="quiet">{{ words.local }}</p>
        </template>
        <button ref="add" type="button" class="button primary" data-research-new @click="start">
          <AppIcon name="plus" />{{ words.add }}
        </button>
        <template v-if="pool.notes.length">
          <div class="actions">
            <strong role="status">{{
              pool.filter === 'all' ? words.count(pool.notes.length) : words.unassignedCount(pool.notes.length)
            }}</strong>
            <select v-model="pool.filter" :aria-label="words.filter" data-research-filter>
              <option value="all">{{ words.all }}</option>
              <option value="unassigned">{{ words.unassigned }}</option>
            </select>
          </div>
          <!-- Bis zur ersten Zuordnung gehören alle Notizen zu „Ohne Persona“. -->
          <ul ref="list" class="side-items">
            <li v-for="note in pool.notes" :key="note.id">
              <button type="button" class="row" :data-research-note="note.id" @click="pool.selected = note">
                <span class="quiet">{{ words.kinds[note.kind] }}</span>
                <strong>{{ note.source }}</strong>
                <span class="excerpt">{{ note.text }}</span>
              </button>
            </li>
          </ul>
        </template>
      </template>
    </div>
  </section>
</template>

<style scoped>
.research {
  font-size: var(--text-m);
}
header,
.actions {
  display: flex;
  align-items: center;
  gap: 6px;
}
header {
  padding: 0 12px 6px;
}
.actions {
  flex-wrap: wrap;
  justify-content: space-between;
}
h2,
h3,
p {
  margin: 0;
  font-size: inherit;
}
.content,
form,
label,
article,
.row {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
}
.content {
  padding: 8px 16px 16px;
  overflow: auto;
  overflow-wrap: anywhere;
  line-height: 1.45;
}
label,
.row,
article {
  gap: 4px;
}
input,
textarea,
select {
  min-width: 0;
  max-width: 100%;
}
.quiet {
  font-size: var(--text-s);
  color: var(--muted);
}
.text-button {
  justify-self: start;
  margin-bottom: 12px;
}
article p,
article h3 {
  user-select: text;
  white-space: pre-wrap;
}
article p {
  margin: 8px 0 16px;
  line-height: 1.6;
}
article small {
  border-top: 1px solid var(--line);
  padding-top: 8px;
  user-select: text;
}
.row {
  padding: 9px;
  width: 100%;
  color: inherit;
  text-align: left;
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: var(--radius-s);
}
.row:hover {
  background: var(--hover);
}
.excerpt {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
