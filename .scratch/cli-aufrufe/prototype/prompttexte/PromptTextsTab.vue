<script setup lang="ts">
/**
 * Der Reiter „Prompt-Texte“ in Einstellungen › Workflow › Vorlagen (cli-aufrufe/24, Q13): links die Liste der Texte
 * des Katalogs, rechts der Entwurf des gewählten in einer Sprache. Liest `prompts.texts`, neu nach jedem
 * `prompts.changed`; speichert mit `prompts.override.set` und setzt mit `prompts.override.reset` zurück, je Text und
 * Sprache. Ein Entwurf bleibt je Text und Sprache, bis er gespeichert oder verworfen ist; ein abgewiesener behält
 * seinen Grund als Wort, gespeichert wird nichts.
 */
import { computed, onBeforeUnmount, reactive, ref, shallowRef } from 'vue'
import { api } from '@src/renderer/src/app/api'
import { currentLanguage } from '@src/renderer/src/composables/use-i18n'
import type { Language } from '@src/shared/i18n'
import type { PromptTextView } from '@src/shared/prompts/prompt-file'
import type { PromptTextId } from '@src/shared/prompts/texts/ids'
import { itemsOf, key } from './prompt-view'
import type { ReasonWord } from './texte'
import PromptTextEditor from './PromptTextEditor.vue'
import PromptTextList from './PromptTextList.vue'

const props = defineProps<{ language?: Language | undefined }>()
const selected = defineModel<PromptTextId>('selected', { required: true })
const filter = defineModel<string>('filter', { required: true })

const views = shallowRef<readonly PromptTextView[]>([])
const items = computed(() => itemsOf(views.value))
const current = computed(() => items.value.find((item) => item.id === selected.value))
const textLanguage = ref<Language>(props.language ?? currentLanguage())
const drafts = reactive(new Map<string, string>())
const refused = reactive(new Map<string, ReasonWord>())
const busy = ref(false)
const here = computed(() => key(selected.value, textLanguage.value))
/** Texte mit einem Entwurf in irgendeiner Sprache. */
const draftIds = computed(
  () => new Set([...drafts.keys()].map((at) => at.slice(0, at.lastIndexOf('@')) as PromptTextId))
)

async function load(): Promise<void> {
  const read = await api.prompts.texts()
  views.value = read.texts
}
void load()
const stop = api.prompts.onChanged(() => void load())
onBeforeUnmount(stop)

function input(text: string): void {
  refused.delete(here.value)
  const saved = current.value?.views[textLanguage.value].text
  if (text === saved) drafts.delete(here.value)
  else drafts.set(here.value, text)
}

async function save(): Promise<void> {
  const text = drafts.get(here.value)
  if (text === undefined) return
  const at = here.value
  busy.value = true
  const reply = await api.prompts.setOverride({ id: selected.value, language: textLanguage.value, text })
  busy.value = false
  if ('reason' in reply) refused.set(at, reply.reason)
  else {
    drafts.delete(at)
    refused.delete(at)
  }
}

async function reset(): Promise<void> {
  const at = here.value
  busy.value = true
  const reply = await api.prompts.resetOverride({ id: selected.value, language: textLanguage.value })
  busy.value = false
  if ('reason' in reply) refused.set(at, reply.reason)
  else refused.delete(at)
}

function discard(): void {
  drafts.delete(here.value)
  refused.delete(here.value)
}
</script>

<template>
  <div class="prompt-texts-frame">
    <div class="prompt-texts">
      <PromptTextList
        v-model:filter="filter"
        :items="items"
        :selected="selected"
        :drafts="draftIds"
        @choose="selected = $event"
      />
      <PromptTextEditor
        v-if="current"
        :views="current.views"
        :language="textLanguage"
        :draft="drafts.get(here)"
        :refused="refused.get(here)"
        :busy="busy"
        @language="textLanguage = $event"
        @input="input"
        @save="save"
        @discard="discard"
        @reset="reset"
      />
    </div>
  </div>
</template>

<style scoped>
/* Liste links, Entwurf rechts wie im Reiter „Vorlagen“; schmal untereinander. */
.prompt-texts-frame {
  container-type: inline-size;
}

.prompt-texts {
  display: grid;
  grid-template-columns: minmax(200px, 250px) minmax(0, 1fr);
  gap: 16px;
}

@container (max-width: 599px) {
  .prompt-texts {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
