<script setup lang="ts">
/**
 * Einen Arbeitsstand anlegen (M15, Tickets 53 und 54): Name, Vorlage und optional Ziel. Die
 * Vorlage bestimmt Abschnitte, Reihenfolge und Anfangsrechte; das Ziel wird der erste Eintrag im
 * Abschnitt „Ziel und Beschreibung“. Eingabe im Namensfeld bestätigt, Escape bricht ab. Nach dem Anlegen öffnet sich der Stand im Editor.
 * Scheitert das Anlegen, bleibt der Name stehen, und der Grund steht als Wort darunter.
 */
import { computed, onMounted, ref, useTemplateRef } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useWorkContextsStore } from '../../stores/work-contexts'
import { ENTRY_LIMITS } from '../../../../shared/work-contexts/entries'
import { WORK_CONTEXT_LIMITS } from '../../../../shared/work-contexts/model'
import { TEMPLATES, type TemplateId } from '../../../../shared/work-contexts/templates'

const emit = defineEmits<{ created: [id: string]; cancel: [] }>()

const t = useMessages()
const contexts = useWorkContextsStore()
const name = ref('')
const template = ref<TemplateId>('feature')
const goal = ref('')
const words = computed(() => t.value.workContextStructure)
const busy = ref(false)
const failed = ref<string>()
const input = useTemplateRef('input')
const ready = computed(() => !!name.value.trim() && !busy.value)

async function submit(): Promise<void> {
  if (!ready.value) return
  busy.value = true
  failed.value = undefined
  const text = goal.value.trim()
  const entries = text ? [{ id: crypto.randomUUID(), section: 'goal', text }] : []
  const created = await contexts.create(name.value.trim(), entries, template.value)
  busy.value = false
  if (created) emit('created', created.id)
  else failed.value = contexts.problem ? t.value.workContexts.problems[contexts.problem.reason] : undefined
}

onMounted(() => input.value?.focus())
</script>

<template>
  <form class="work-context-create" @submit.prevent="submit" @keydown.esc.stop.prevent="emit('cancel')">
    <input
      ref="input"
      v-model="name"
      type="text"
      :aria-label="t.workContexts.name"
      :placeholder="t.workContexts.newContext"
      :maxlength="WORK_CONTEXT_LIMITS.title"
      :aria-invalid="failed ? 'true' : undefined"
    />
    <label class="field">
      <span class="caption">{{ words.template }}</span>
      <select v-model="template">
        <option v-for="id in TEMPLATES" :key="id" :value="id">{{ words.templates[id] }}</option>
      </select>
    </label>
    <label class="field">
      <span class="caption">{{ words.goal }}</span>
      <textarea v-model="goal" rows="3" :maxlength="ENTRY_LIMITS.text" />
    </label>
    <div class="row-actions">
      <button type="submit" class="button primary small" :disabled="!ready">{{ t.workContexts.add }}</button>
      <button type="button" class="button quiet small" @click="emit('cancel')">{{ t.workContexts.cancel }}</button>
    </div>
    <p v-if="failed" class="failed" role="status">{{ failed }}</p>
  </form>
</template>

<style scoped>
.work-context-create {
  display: grid;
  gap: 6px;
  padding: 4px 16px 10px;
}

.work-context-create input,
.work-context-create select,
.work-context-create textarea {
  width: 100%;
}

.field {
  display: grid;
  gap: 4px;
}

.caption {
  color: var(--muted);
  font-size: var(--text-s);
}

.work-context-create textarea {
  resize: vertical;
}

.row-actions {
  display: flex;
  gap: 6px;
}

.failed {
  margin: 0;
  color: var(--red);
  font-size: var(--text-s);
}
</style>
