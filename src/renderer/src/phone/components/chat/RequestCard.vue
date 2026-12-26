<script setup lang="ts">
/** Worauf der Agent wartet. Die Knöpfe und das Feld für eine eigene Antwort stehen am unteren Rand (`DecisionDock`). */
import { computed } from 'vue'
import type { RemoteRequest } from '../../../../../shared/remote'
import { questionParts } from '../../../../../shared/sessions/native-question'
import DiffTable from '../../../components/ui/DiffTable.vue'
import { useMessages } from '../../../composables/use-i18n'
import { changeSides, changeView } from '../../chat/change-view'
import { useRemoteText } from '../../composables/use-remote-text'

const props = defineProps<{
  request: Pick<RemoteRequest, 'kind' | 'subject' | 'choices' | 'change'>
  /** Statt „Frage“, etwa wie viele noch folgen. */
  heading?: string | undefined
}>()
/** Die gewählte Antwort auf eine Frage. */
const answer = defineModel<string>({ required: true })
const t = useRemoteText()
const messages = useMessages()
const question = computed(() => (props.request.kind === 'question' ? questionParts(props.request) : undefined))
const title = computed(() => (question.value && props.heading) ?? t.value[props.request.kind])
const subject = computed(() =>
  question.value ? { text: question.value.question, look: 'asked' } : { text: props.request.subject, look: 'code' }
)
const change = computed(() => {
  const proposed = props.request.change
  return (
    proposed && {
      title: messages.value.nativeOptions.change[proposed.operation],
      folder: props.request.subject.replace(/[^\\/]*$/, ''),
      name: props.request.subject.replace(/^.*[\\/]/, ''),
      view: changeView(proposed),
      sides: changeSides(proposed)
    }
  )
})
</script>

<template>
  <section class="request" tabindex="-1" :aria-label="t[request.kind]">
    <h2>{{ title }}<span v-if="change" class="how"> · {{ change.title }}</span></h2>
    <p v-if="change" class="subject code"><span class="how">{{ change.folder }}</span><b>{{ change.name }}</b></p>
    <p v-else class="subject" :class="subject.look">{{ subject.text }}</p>
    <div v-if="change" class="patch"><DiffTable :view="change.view" :sides="change.sides" wrap /></div>
    <div v-if="question?.choices.length" class="choices" role="radiogroup" :aria-label="question.question">
      <label v-for="choice in question.choices" :key="choice.value"
        ><input v-model="answer" type="radio" name="answer" :value="choice.value" /><span
          >{{ choice.label }}<small v-if="choice.recommended" class="recommended">{{ t.recommended }}</small
          ><small v-if="choice.detail">{{ choice.detail }}</small></span
        ></label
      >
    </div>
  </section>
</template>

<style scoped>
.request {
  margin-top: 16px;
  padding: 14px;
  background: var(--amber-bg);
  border: 1px solid var(--amber-line);
  border-radius: var(--radius-l);
}

.request h2 {
  margin: 0;
}

.how {
  color: var(--muted);
  font-weight: 400;
}

.subject {
  margin: 4px 0 0;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

.asked {
  font-size: var(--text-l);
  font-weight: 650;
}

.code {
  font: var(--text-m) / 1.5 var(--mono);
}

.patch {
  margin-top: 6px;
  padding: 6px 0;
  overflow-x: auto;
  font: var(--text-s) / 1.6 var(--mono);
  background: var(--inset);
  border-radius: var(--radius-m);
}

.choices {
  margin-top: 10px;
}

.choices > label {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 48px;
  margin: 0 -8px;
  padding: 6px 8px;
  overflow-wrap: anywhere;
  border-top: 1px solid var(--amber-line);
}

/* Die ganze Zeile zeigt die Wahl, nicht nur der Punkt davor. */
.choices > label:has(:checked) {
  background: var(--selected);
  border-radius: var(--radius-m);
}

small {
  display: block;
  color: var(--muted);
  font-size: var(--text-s);
}

.recommended {
  color: var(--amber);
}
</style>
