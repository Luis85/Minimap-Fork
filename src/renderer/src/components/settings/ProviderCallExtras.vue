<script setup lang="ts">
/**
 * „Zusatzargumente“ eines Wegs (cli-aufrufe/10, Q4, Q21): ein Feld, das die Eingabe in Wörter trennt (nie Shell-Text),
 * „Übernehmen“ und „Zurücksetzen“; gespeichert wird erst mit „Übernehmen“. Ein abgewiesenes Speichern (`flag-locked`,
 * `value-invalid`) steht als Wort am Wort, das es auslöst, gespeichert wird nichts. Ein gespeichertes Wort mit einer
 * Vorlagenvariable, die der Weg nicht kennt, trägt den Grund der Vorschau (Q26); nur diese Wörter stehen unter dem
 * Feld, die übrigen nicht ein zweites Mal.
 */
import { computed, ref, watch } from 'vue'
import { extraProblems } from '../../../../shared/cli-calls/compose'
import type { CliCallReason } from '../../../../shared/cli-calls/types'
import { useCliCallMessages } from '../../composables/use-cli-call-messages'
import { joinWords, splitWords } from '../../settings/call-view'
import { useCliCallsStore } from '../../stores/cli-calls'

type Reason = CliCallReason | 'unsaved'

const props = defineProps<{
  pathId: string
  extra: readonly string[]
  unavailable?: { reason: CliCallReason; extra: number[] } | undefined
}>()
const t = useCliCallMessages()
const words = computed(() => t.value.cliCalls.view)
const store = useCliCallsStore()
const draft = ref(joinWords(props.extra))
const refused = ref<Reason>()
/** Nach einem abgewiesenen Speichern: die Wörter mit ihrem Grund. */
const refusedWords = ref<{ word: string; reason: Reason }[]>([])

// Nur ein anderer gespeicherter Stand ersetzt den Entwurf; ein Neuladen der Vorschau (neues Feld, gleiche Wörter) nicht.
watch(
  () => joinWords(props.extra),
  (saved) => {
    draft.value = saved
    touched()
  }
)

const dirty = computed(() => joinWords(splitWords(draft.value)) !== joinWords(props.extra))
/** Gespeicherte Wörter, die der Weg so nicht nimmt (Q26). */
const unavailableWords = computed(() => {
  const unavailable = props.unavailable
  if (!unavailable) return []
  return unavailable.extra.flatMap((index) => {
    const word = props.extra[index]
    return word === undefined ? [] : [{ word, reason: unavailable.reason }]
  })
})
/** Abgewiesene Wörter nach „Übernehmen“, sonst die Wörter, die die Vorschau nicht füllen kann (Q26). */
const checks = computed(() => (refusedWords.value.length ? refusedWords.value : unavailableWords.value))

function touched(): void {
  refused.value = undefined
  refusedWords.value = []
}

async function apply(): Promise<void> {
  touched()
  const args = splitWords(draft.value)
  const reply = await store.setExtra(props.pathId, args)
  if (!('reason' in reply)) return
  refused.value = reply.reason
  refusedWords.value = extraProblems(props.pathId, args).flatMap((reason, index) =>
    reason ? [{ word: args[index]!, reason }] : []
  )
}

async function reset(): Promise<void> {
  touched()
  const reply = await store.reset({ scope: 'extra', path: props.pathId })
  if ('reason' in reply) refused.value = reply.reason
}
</script>

<template>
  <h2 data-setting="call-extra">{{ words.extra }}</h2>
  <form class="call-extra" @submit.prevent="apply">
    <input
      v-model="draft"
      class="call-extra-input"
      name="call-extra"
      :aria-label="words.extra"
      :aria-invalid="refused ? 'true' : undefined"
      spellcheck="false"
      autocomplete="off"
      @input="touched"
    />
    <span class="call-extra-actions">
      <span v-if="refused && !refusedWords.length" class="state error" role="status">{{ words.reasons[refused] }}</span>
      <button class="button" type="submit" :disabled="!dirty">{{ words.apply }}</button>
      <button v-if="extra.length" class="button quiet" type="button" @click="reset">{{ words.reset }}</button>
    </span>
  </form>
  <ul v-if="checks.length" class="call-checks" :role="refusedWords.length ? 'status' : undefined">
    <li v-for="item in checks" :key="item.word">
      <code>{{ item.word }}</code>
      <span class="state error">{{ words.reasons[item.reason] }}</span>
    </li>
  </ul>
</template>

<style scoped>
.call-extra {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 10px 0;
}

.call-extra-input {
  flex: 1 1 260px;
  min-width: 0;
  font-family: var(--mono);
}

.call-extra-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.state {
  color: var(--muted);
  font-size: var(--text-s);
}

.state.error {
  color: var(--red);
}

input[aria-invalid='true'] {
  border-color: var(--red);
}

.call-checks {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 16px;
  margin: 0 0 4px;
  padding: 0;
  list-style: none;
}

.call-checks li {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.call-checks code {
  font: var(--text-s) / 1.4 var(--mono);
}
</style>
