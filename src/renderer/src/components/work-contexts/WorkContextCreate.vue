<script setup lang="ts">
/**
 * Einen Arbeitsstand anlegen (M15, Ticket 53): nur der Name; Vorlagen folgen mit Ticket 54.
 * Eingabe bestätigt, Escape bricht ab. Nach dem Anlegen öffnet sich der Stand im Editor.
 * Scheitert das Anlegen, bleibt der Name stehen, und der Grund steht als Wort darunter.
 */
import { computed, onMounted, ref, useTemplateRef } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useWorkContextsStore } from '../../stores/work-contexts'
import { WORK_CONTEXT_LIMITS } from '../../../../shared/work-contexts/model'

const emit = defineEmits<{ created: [id: string]; cancel: [] }>()

const t = useMessages()
const contexts = useWorkContextsStore()
const name = ref('')
const busy = ref(false)
const failed = ref<string>()
const input = useTemplateRef('input')
const ready = computed(() => !!name.value.trim() && !busy.value)

async function submit(): Promise<void> {
  if (!ready.value) return
  busy.value = true
  failed.value = undefined
  const created = await contexts.create(name.value.trim())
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

.work-context-create input {
  width: 100%;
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
