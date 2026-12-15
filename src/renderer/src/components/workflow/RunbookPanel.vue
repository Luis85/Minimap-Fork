<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useTemplateRef, watch } from 'vue'
import { stepStates, type RunbookStep } from '../../../../shared/workflow/runbook'
import { api } from '../../app/api'
import { useMessages } from '../../composables/use-i18n'
import type { TicketNotes } from '../../composables/use-ticket-notes'
import type { Runbook } from '../../composables/use-runbook'
import ReviewTabHeader from './ReviewTabHeader.vue'
import ReviewNoteEditor from './ReviewNoteEditor.vue'
import RunbookEditor from './RunbookEditor.vue'
import './review-tab.css'

const props = defineProps<{ model: Runbook; notes?: TicketNotes }>()
const t = useMessages()
const words = computed(() => t.value.workflow.runbook)
const list = useTemplateRef('list')
const editor = useTemplateRef('editor')
const copied = ref<boolean>()
watch(
  () => props.model.selected,
  () => {
    copied.value = undefined
  }
)
onMounted(() => props.model.start())
async function edit(step?: RunbookStep) {
  props.model.edit(step)
  await nextTick()
  editor.value?.querySelector('input')?.focus()
}
async function move(id: string, direction: number) {
  const rows = props.model.visible
  const next = rows[rows.findIndex((row) => row.step.id === id) + direction]
  if (!next) return
  props.model.choose(next.step.id)
  await nextTick()
  list.value?.querySelector<HTMLButtonElement>('[aria-current=step]')?.focus()
}
async function copy(step: RunbookStep) {
  const reply = await api.clipboard.writeText(step.command).catch(() => ({ ok: false }))
  if (props.model.selected === step) copied.value = reply.ok
}
async function status(step: RunbookStep, event: Event) {
  const select = event.target
  if (!(select instanceof HTMLSelectElement)) return
  const state = stepStates.find((s) => s === select.value)
  if (state) await props.model.save({ ...step, status: state })
  if (props.model.selected === step) select.value = step.status
}
</script>
<template>
  <section class="review-tab runbook" :aria-label="words.title" @keydown.ctrl.enter.stop @keydown.meta.enter.stop>
    <ReviewTabHeader
      :title="words.title"
      :add="words.add"
      action="add-step"
      :disabled="!model.version || model.busy || !!model.draft"
      @create="edit()"
    />
    <div v-if="model.error" role="alert">
      {{ words.reason[model.error] }}
      <button class="button quiet" type="button" @click="model.load()">{{ words.reload }}</button>
    </div>
    <p v-if="!model.version && model.busy" role="status">{{ words.loading }}</p>
    <div v-if="model.draft" ref="editor">
      <RunbookEditor
        :key="model.draft.id"
        :step="model.draft"
        :busy="model.busy"
        @edit="model.draft = $event"
        @save="model.save"
        @cancel="model.draft = undefined"
      />
    </div>
    <template v-if="model.version">
      <div v-if="model.steps.length">
        <div class="run-progress" aria-live="polite">
          <strong>{{ words.delivery }}</strong><span>{{ words.progress(model.done, model.steps.length) }}</span>
        </div>
        <progress :value="model.done" :max="model.steps.length" :aria-label="words.delivery" />
        <div class="run-filters">
          <input
            type="search"
            v-model="model.query"
            :placeholder="words.search"
            :aria-label="words.search"
            @keydown.esc.stop.prevent="model.query = ''"
          />
          <button class="button quiet" type="button" :aria-pressed="!model.pending" @click="model.pending = false">
            {{ words.all }}
          </button>
          <button
            class="button quiet pending"
            type="button"
            :aria-pressed="model.pending"
            @click="model.pending = true"
          >
            {{ words.pending }}
          </button>
        </div>
      </div>
      <ol ref="list" v-if="model.visible.length" :style="{ '--steps': model.visible.length }">
        <li v-for="{ step, index } in model.visible" :key="step.id">
          <button
            type="button"
            class="run-step"
            :aria-current="model.selected === step ? 'step' : undefined"
            :aria-label="
              [words.step(index + 1), words.states[step.status], words.types[step.type], step.name].join(' · ')
            "
            @click="model.choose(step.id)"
            @keydown.down.prevent="move(step.id, 1)"
            @keydown.up.prevent="move(step.id, -1)"
          >
            <span>{{ index + 1 }}</span><span :class="step.status">{{ words.states[step.status] }}</span>
            <span class="name"
              >{{ step.name }}<code v-if="step.command" class="truncate">{{ step.command }}</code></span
            >
            <small>{{ step.reference || words.types[step.type] }}</small>
          </button>
          <section v-if="model.selected === step" class="step-details" :aria-label="words.step(index + 1)">
            <span>{{ words.step(index + 1) }} · {{ words.types[step.type] }}</span>
            <h3>{{ step.name }}</h3>
            <p v-if="step.reference">{{ words.reference }} · {{ step.reference }}</p>
            <p v-if="step.environment">{{ words.environment }} · {{ step.environment }}</p>
            <p v-if="step.details">{{ step.details }}</p>
            <code v-if="step.command">{{ step.command }}</code>
            <div class="run-actions">
              <label
                >{{ words.status }}
                <select
                  class="step-status"
                  :disabled="model.busy || !!model.draft"
                  :value="step.status"
                  @change="status(step, $event)"
                >
                  <option v-for="state in stepStates" :key="state" :value="state">{{ words.states[state] }}</option>
                </select></label
              >
              <button v-if="step.command" type="button" class="copy-command button quiet" @click="copy(step)">
                {{ words.copy }}
              </button>
              <span v-if="copied !== undefined" role="status">{{ copied ? words.copied : words.copyFailed }}</span>
              <button
                type="button"
                class="edit-step button quiet"
                :disabled="model.busy || !!model.draft"
                @click="edit(step)"
              >
                {{ words.edit }}
              </button>
              <button
                v-if="notes"
                type="button"
                class="button quiet"
                @click="notes.open({ kind: 'runbook', key: step.id }, model.version)"
              >
                {{ t.workflow.ticketNotes.add }}
              </button>
            </div>
            <ReviewNoteEditor
              v-if="notes && notes.editor?.anchor.kind === 'runbook' && notes.editor.anchor.key === step.id"
              :model="notes"
            />
          </section>
        </li>
      </ol>
      <p v-else-if="model.steps.length">
        {{ words.none }} <button type="button" class="button quiet" @click="model.reset()">{{ words.reset }}</button>
      </p>
      <p v-else>{{ words.empty }}</p>
    </template>
  </section>
</template>
<style scoped>
.runbook {
  container-type: inline-size;
}
.run-progress,
.run-filters,
.run-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.run-progress {
  justify-content: space-between;
  font-variant-numeric: tabular-nums;
}
progress {
  width: 100%;
  height: 6px;
  accent-color: var(--green);
}
.run-filters {
  margin-block: 12px;
}
.run-filters input {
  flex: 1;
  min-width: min(100%, 160px);
}
.run-filters [aria-pressed='true'],
.run-step[aria-current] {
  background: var(--accent-bg);
  color: var(--text);
}
ol {
  padding: 0;
  list-style: none;
  margin: 0;
}
.run-step {
  display: grid;
  grid-template-columns: 2ch 10ch minmax(0, 1fr) minmax(0, 20%);
  align-items: baseline;
  gap: 8px;
  width: 100%;
  text-align: left;
  background: none;
  border: 0;
  border-bottom: 1px solid var(--line);
  font: inherit;
  color: var(--muted);
  padding: 10px 6px;
  cursor: pointer;
}
.run-step:hover {
  background: var(--hover);
}
.name {
  min-width: 0;
  color: var(--text);
}
.done {
  color: var(--green);
}
.blocked {
  color: var(--red);
}
code {
  display: block;
  color: var(--muted);
  font: var(--text-s)/1.5 var(--mono);
}
.step-details {
  min-width: 0;
  padding: 12px;
  background: var(--sidebar);
  border-radius: var(--radius-s);
  align-self: start;
}
.step-details :is(code, p) {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.step-details code {
  background: var(--base);
  padding: 8px;
}
.run-actions {
  margin-top: 16px;
}
@container (min-width:740px) {
  ol {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    grid-template-rows: repeat(var(--steps), auto);
    column-gap: 18px;
    align-items: start;
  }
  li {
    display: contents;
  }
  .run-step {
    grid-column: 1;
  }
  .step-details {
    grid-column: 2;
    grid-row: 1/-1;
  }
}
</style>
