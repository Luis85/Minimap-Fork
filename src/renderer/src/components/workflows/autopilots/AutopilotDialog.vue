<script setup lang="ts">
import { computed } from 'vue'
import { MOST_PARALLEL } from '../../../../../shared/workflows/autopilots/limits'
import { useAutopilotForm, type AutopilotSubject } from '../../../composables/use-autopilot-form'
import { useMessages } from '../../../composables/use-i18n'
import { useWorkflowAutopilotsStore } from '../../../stores/workflow-autopilots'
import { isOn } from '../../../../../shared/workflows/autopilots/list'
import { problemText } from '../../../workflows/autopilots/lines'
import { factWords } from '../../../workflows/facts'
import { rightTexts } from '../../../workflows/autopilots/rights'
import { texts } from '../../../workflows/autopilots/texts'
import ModalDialog from '../../ui/ModalDialog.vue'
import MissedOccurrences from '../triggers/MissedOccurrences.vue'
import AutopilotStart from './AutopilotStart.vue'

/** Autopilot einrichten, ändern, einschalten und entfernen (workflows/76); was er darf, steht vor dem Klick da. */
const props = defineProps<{ subject: AutopilotSubject }>()
const emit = defineEmits<{ close: [] }>()
const store = useWorkflowAutopilotsStore()
const form = useAutopilotForm(props.subject)
const { existing, name, trigger, chosen, parallel, source, rights, problem, options, missing, ready } = form
const { open: proposal, outdated } = form.proposal
const t = useMessages()
const l = computed(texts)
const done = computed(() => factWords(source.value, t.value.workflows.canvas.fields.facts))
const waiting = computed(() =>
  existing.value?.activation?.status === 'waiting' ? existing.value.activation : undefined
)
const title = computed(() => existing.value?.entry.name ?? l.value.setUpTitle)
const action = computed(() => (existing.value && isOn(existing.value) ? l.value.save : l.value.enable))
/** Ein Vorschlag lässt sich verwerfen, ein eingerichteter Autopilot entfernen. */
const dismissal = computed(() => {
  if (existing.value) return { label: l.value.remove, step: form.remove }
  return proposal.value && { label: l.value.discard, step: form.proposal.discard }
})
const alert = computed(() => {
  if (outdated.value) return l.value.proposal[outdated.value]
  if (problem.value) return problemText(problem.value, t.value.workflows)
  return missing.value.length ? l.value.missing(missing.value.join(', ')) : undefined
})
async function finish(step: () => Promise<boolean>) {
  if (await step()) emit('close')
}
</script>
<template>
  <ModalDialog
    class="modal-dialog form-dialog autopilot"
    aria-labelledby="autopilot-title"
    return-focus
    :busy="store.busy"
    @close="emit('close')"
  >
    <header class="dialog-heading">
      <h1 id="autopilot-title">{{ title }}</h1>
      <span v-if="proposal" class="from">{{ l.proposedBy(proposal.proposer) }}</span>
    </header>
    <div class="content">
      <label class="field"><span class="caption">{{ l.name }}</span><input v-model="name" data-field="name" /></label>
      <AutopilotStart :trigger="trigger" :settings="source?.settings" @patch="form.patch" @assign="form.assign" />
      <MissedOccurrences v-if="waiting" :row="waiting" :trigger="trigger" />
      <label class="field"
        ><span class="caption">{{ l.workflow }}</span>
        <select :value="chosen" data-field="workflow" @change="form.choose(($event.target as HTMLSelectElement).value)">
          <option v-if="!chosen" value="">{{ l.choose }}</option>
          <option v-for="option in options" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select></label
      >
      <label class="field"
        ><span class="caption">{{ l.parallel }}</span
        ><input v-model.number="parallel" type="number" required min="1" :max="MOST_PARALLEL" data-field="parallel"
      /></label>
      <section v-if="rights.length" aria-labelledby="autopilot-rights">
        <h2 id="autopilot-rights">{{ l.rights }}</h2>
        <ul>
          <li v-for="right in rightTexts(rights, t.providerSettings)" :key="right">{{ right }}</li>
        </ul>
      </section>
      <section v-if="done.length" aria-labelledby="autopilot-done">
        <h2 id="autopilot-done">{{ l.doneWhen }}</h2>
        <ul>
          <li v-for="fact in done" :key="fact">{{ fact }}</li>
        </ul>
      </section>
      <p v-if="alert" role="alert">{{ alert }}</p>
    </div>
    <footer class="dialog-actions">
      <button
        v-if="dismissal"
        type="button"
        class="button quiet remove"
        :disabled="store.busy || !!outdated"
        @click="finish(dismissal.step)"
      >
        {{ dismissal.label }}
      </button>
      <button type="button" class="button" :disabled="store.busy" @click="emit('close')">{{ l.cancel }}</button>
      <button type="button" class="button primary" :disabled="!ready" @click="finish(form.submit)">{{ action }}</button>
    </footer>
  </ModalDialog>
</template>
<style scoped>
.autopilot {
  width: min(560px, calc(100vw - 32px));
}
.autopilot[open],
.content {
  display: flex;
  flex-direction: column;
}
.content {
  gap: 14px;
  padding: 16px;
  overflow: auto;
  overflow-wrap: anywhere;
}
.content :deep(.field),
.content p {
  margin: 0;
}
h2 {
  margin: 0 0 4px;
}
ul {
  margin: 0;
  padding-left: 18px;
}
.from {
  color: var(--muted);
  font-size: var(--text-m);
}
.remove {
  margin-right: auto;
}
</style>
