<script setup lang="ts">
/**
 * Eine der zwei Listen aus „Dateien mit Zugangsdaten“ (agenten-zugriff/73): je Eintrag ein Feld mit „Entfernen“, darunter
 * ein leeres mit „Hinzufügen“. Gespeichert wird beim Verlassen des Felds oder mit der Eingabetaste. Ein ungültiges Muster
 * nennt seinen Grund als Wort, bleibt im Feld stehen und wird nicht gespeichert. Auch ein schon gespeichertes nennt ihn:
 * `**` als Ordner aus einer früheren Fassung schützt weniger, als es aussieht.
 *
 * Das leere Feld samt „Hinzufügen“ bleibt beim Ergänzen dasselbe Element (`new` als Schlüssel) und rückt eine Zeile tiefer:
 * So bleibt der Fokus darin, und wer das nächste Muster gleich weitertippt, schreibt nicht in das eben gespeicherte.
 */
import { computed, ref, useId, watch } from 'vue'
import {
  CREDENTIAL_PATTERN_MAX,
  CREDENTIAL_PATTERNS_MAX,
  credentialPatternProblem,
  type CredentialFiles
} from '../../../../shared/credential-files'
import { useMessages } from '../../composables/use-i18n'

const props = defineProps<{
  list: keyof CredentialFiles
  names: readonly string[]
  /** Die Vorgabe, wenn die Liste von ihr abweicht. */
  preset?: readonly string[] | undefined
}>()
const emit = defineEmits<{ save: [names: string[]] }>()
const t = useMessages()
const words = computed(() => t.value.settingsPage.credentials)
const id = useId()

/** Was in den Feldern steht; das letzte ist das neue. */
const drafts = ref<string[]>([])
watch(
  () => props.names,
  (names, before) => {
    // Ein ungültiger Entwurf überlebt eine Änderung an einer anderen Zeile oder in einem anderen Fenster nicht, der neue schon.
    drafts.value = [...names, before ? (drafts.value[before.length] ?? '') : '']
  },
  { immediate: true }
)
/** Beide Schrägstriche trennen Ordner. */
const slashed = (name: string) => name.replaceAll('\\', '/')
const isNew = (index: number) => index === props.names.length

function problemAt(index: number): string | undefined {
  const draft = (drafts.value[index] ?? '').trim()
  if (isNew(index) && draft === '') return undefined
  const isStored = draft === props.names[index]
  if (!isStored && props.names.some((name, other) => other !== index && slashed(name) === slashed(draft)))
    return words.value.problems.duplicate
  if (isNew(index) && props.names.length >= CREDENTIAL_PATTERNS_MAX) return words.value.problems.full
  const problem = credentialPatternProblem(draft)
  return problem && words.value.problems[problem]
}

/** Seit dem letzten Klick auf „Entfernen“ kam ein Muster dazu. */
let justAdded = false

function commit(index: number): void {
  const draft = (drafts.value[index] ?? '').trim()
  if (draft === '' && isNew(index)) return
  if (draft === props.names[index] || problemAt(index)) return
  if (isNew(index)) {
    drafts.value[index] = ''
    justAdded = true
  }
  emit('save', isNew(index) ? [...props.names, draft] : props.names.map((name, at) => (at === index ? draft : name)))
}

/**
 * Der zweite Klick eines Doppelklicks auf „Hinzufügen“ trifft „Entfernen“, das an dieselbe Stelle rückte; er zählt nicht
 * (`detail` zählt die Klicks einer schnellen Folge).
 */
function remove(index: number, { detail }: MouseEvent): void {
  const isDoubleAdd = justAdded && detail > 1
  justAdded = false
  if (isDoubleAdd) return
  emit(
    'save',
    props.names.filter((_name, at) => at !== index)
  )
}
</script>

<template>
  <div class="credential-names" role="group" :aria-labelledby="id">
    <p :id="id" class="credential-names-title">{{ words[list] }}</p>
    <p v-if="!names.length" class="settings-empty">{{ words.none[list] }}</p>
    <form
      v-for="(_draft, index) in drafts"
      :key="isNew(index) ? 'new' : index"
      class="credential-name"
      @submit.prevent="commit(index)"
    >
      <input
        v-model="drafts[index]"
        type="text"
        :name="`credential-${list}-${index}`"
        :aria-label="isNew(index) ? words.newName[list] : names[index]"
        :aria-invalid="problemAt(index) !== undefined || undefined"
        :aria-describedby="problemAt(index) ? `${id}-${index}` : undefined"
        :maxlength="CREDENTIAL_PATTERN_MAX"
        spellcheck="false"
        autocomplete="off"
        @change="commit(index)"
      />
      <button
        v-if="isNew(index)"
        class="button quiet"
        type="submit"
        :aria-disabled="!drafts[index]?.trim() || undefined"
      >
        {{ words.add }}
      </button>
      <button
        v-else
        class="button quiet"
        type="button"
        :aria-label="words.removeName(names[index] ?? '')"
        @click="remove(index, $event)"
      >
        {{ t.settingsPage.remove }}
      </button>
      <span v-if="problemAt(index)" :id="`${id}-${index}`" class="state error" role="status">{{
        problemAt(index)
      }}</span>
    </form>
    <p v-if="preset" class="credential-preset">{{ words.preset(preset.join(', ')) }}</p>
  </div>
</template>

<style scoped>
/* Eine Spalte für alle Knöpfe: „Hinzufügen“ ist breiter als „Entfernen“, die Felder enden trotzdem gleich. */
.credential-names {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  column-gap: 8px;
}

.credential-names > * {
  grid-column: 1 / -1;
}

.credential-names-title {
  margin: 14px 0 6px;
  font-weight: 600;
}

.credential-name {
  display: grid;
  grid-template-columns: subgrid;
  align-items: center;
  row-gap: 4px;
  padding: 3px 0;
}

.credential-name input {
  min-width: 0;
  margin: 0;
  font-family: var(--mono);
}

.credential-name .button {
  justify-self: end;
}

.credential-preset,
.state {
  margin: 6px 0 0;
  color: var(--muted);
  font-size: var(--text-s);
  overflow-wrap: anywhere;
}

.state.error {
  grid-column: 1 / -1;
  margin: 0;
  color: var(--red);
}
</style>
