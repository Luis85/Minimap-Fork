<script setup lang="ts">
import { computed, ref } from 'vue'
import * as v from 'valibot'
import { checkPlan, type CheckPlan } from '../../../../shared/workflow/check-plan'
import type { Criterion, Ticket } from '../../../../shared/workflow/model'
import { useMessages } from '../../composables/use-i18n'
import { useWorkflowWritesStore } from '../../stores/workflow-writes'

const props = defineProps<{
  path: Ticket['path']
  criterion: Criterion
  index: number
  readOnly: boolean
  busy: boolean
}>()
const writes = useWorkflowWritesStore()
const t = useMessages()
const words = computed(() => t.value.workflow.ticket.plan)
const plan = computed(() => props.criterion.plan)
const editing = ref(false)
const depth = ref<CheckPlan['kind']>('standard')
const source = ref<CheckPlan['reference']['kind']>('manual')
const expectation = ref('')
const workflow = ref('')
const version = ref('')
function edit(): void {
  const reference = plan.value?.reference
  depth.value = plan.value?.kind ?? 'standard'
  source.value = reference?.kind ?? 'manual'
  expectation.value = plan.value?.expectation ?? ''
  workflow.value = reference?.kind === 'workflow' ? reference.id : ''
  version.value = reference?.kind === 'workflow' ? reference.version : ''
  editing.value = true
}

const draft = computed(() => {
  const reference =
    source.value === 'workflow'
      ? { kind: source.value, id: workflow.value, version: version.value }
      : { kind: source.value }
  const result = v.safeParse(checkPlan, { kind: depth.value, expectation: expectation.value, reference })
  return result.success ? result.output : undefined
})

async function save(value: CheckPlan | null | undefined): Promise<void> {
  if (value === undefined || props.busy || props.readOnly) return
  const done = await writes.update(props.path, {
    kind: 'criterionPlan',
    index: props.index,
    label: props.criterion.label,
    plan: value
  })
  if (done) editing.value = false
}
</script>

<template>
  <div v-if="plan || !readOnly" class="check-plan">
    <form
      v-if="editing && !readOnly"
      class="plan-editor"
      @submit.prevent="save(draft)"
      @keydown.esc.stop="editing = false"
    >
      <label
        >{{ words.depth }}
        <select v-model="depth" name="depth">
          <option v-for="(label, id) in words.depths" :key="id" :value="id">{{ label }}</option>
        </select>
      </label>
      <label>{{ words.expectation }}<input v-model="expectation" name="expectation" maxlength="500" required /></label>
      <label
        >{{ words.source }}
        <select v-model="source" name="source">
          <option v-for="(label, id) in words.sources" :key="id" :value="id">{{ label }}</option>
        </select>
      </label>
      <template v-if="source === 'workflow'">
        <label>{{ words.id }}<input v-model="workflow" name="workflow" maxlength="128" required /></label>
        <label>{{ words.version }}<input v-model="version" name="version" maxlength="128" required /></label>
      </template>
      <small v-if="expectation.includes('·')">{{ words.separator }}</small>
      <small v-else-if="source === 'workflow' && expectation.trim() && !draft">{{ words.identifier }}</small>
      <div class="actions">
        <button class="button" type="submit" :disabled="busy || !draft">{{ words.save }}</button>
        <button class="button" type="button" @click="editing = false">{{ words.cancel }}</button>
        <button v-if="plan" class="button" type="button" :disabled="busy" @click="save(null)">
          {{ words.remove }}
        </button>
      </div>
    </form>
    <template v-else>
      <div v-if="plan">
        <strong>{{ words.planned }}</strong> · {{ words.depths[plan.kind] }} · {{ words.sources[plan.reference.kind] }}
        <span v-if="plan.reference.kind === 'workflow'">{{ plan.reference.id }}@{{ plan.reference.version }}</span>
        <div>{{ plan.expectation }}</div>
      </div>
      <button v-if="!readOnly" type="button" class="edit-plan" :disabled="busy" @click="edit">
        {{ plan ? words.edit : words.add }}
      </button>
    </template>
  </div>
</template>

<style scoped>
.check-plan {
  flex-basis: 100%;
  min-width: 0;
  margin: -4px 0 6px 22px;
  color: var(--muted);
  font-size: var(--text-s);
  overflow-wrap: anywhere;
}
.edit-plan {
  color: var(--muted);
  padding: 2px 0;
}
.edit-plan:hover {
  color: var(--text);
}
.plan-editor,
.plan-editor label {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 6px;
}
.plan-editor input,
.plan-editor select {
  min-width: 0;
  width: 100%;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
</style>
