<script setup lang="ts">
/**
 * Der Editor des C4-Modells (agent-driven-interactions/51): Formulare für Element, Beziehung und Sicht, Ableiten,
 * JSON und neues Modell. Alles wirkt auf den Vorschlag (`use-c4-proposal.ts`), eine geprüfte Kopie gegen die
 * gebundene Fassung; der Baustein zeigt währenddessen die Kandidatenfassung. Der Stand steht immer als Wort da:
 * Entwurf, Veraltet oder Unverändert, ein abgewiesener Schritt mit dem Wort seiner Regel und der Stelle.
 */
import { computed, ref } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import type { C4ProposalEditing } from '../../composables/use-c4-proposal'
import { refusalText } from '../../interactions/c4-edit-form'
import C4ElementForm from './C4ElementForm.vue'
import C4ModelTools from './C4ModelTools.vue'
import C4RelationForm from './C4RelationForm.vue'
import C4ViewForm from './C4ViewForm.vue'
import './c4-editor.css'

const props = defineProps<{ editing: C4ProposalEditing; viewId: string; selectedId?: string | undefined }>()

const messages = useMessages()
const t = computed(() => messages.value.interactions.c4Editor)
const words = computed(() => messages.value.interactions.architecture)

const TABS = ['element', 'relation', 'view', 'derive', 'json', 'fresh'] as const
const tab = ref<(typeof TABS)[number]>('element')

const state = computed(() => props.editing.state.value)
const proposal = computed(() => props.editing.proposal.value)
const status = computed(() =>
  state.value?.stale
    ? t.value.status.stale
    : proposal.value?.edits.length
      ? t.value.status.draft
      : t.value.status.unchanged
)
const viewTitle = (id: string) => {
  const view =
    state.value?.model.views.find((item) => item.id === id) ?? proposal.value?.base.views.find((item) => item.id === id)
  return view ? words.value.viewOption(words.value.viewKind[view.kind], view.title) : id
}
const refusal = computed(() => {
  const found = props.editing.refusal.value
  return found && refusalText(t.value, found)
})
const outcome = computed(() => {
  const found = props.editing.outcome.value
  if (!found) return undefined
  if ('adopted' in found) return t.value.adopted(found.adopted)
  const reasons: Record<string, string> = t.value.reasons
  return reasons[found.reason] ?? t.value.reasons.other
})
</script>

<template>
  <section class="c4-editor" :aria-label="t.editor" data-test="c4-editor">
    <header class="control-row c4-editor-head">
      <h4>{{ t.editor }}</h4>
      <span class="c4-status" data-test="c4-proposal-status">{{ status }}</span>
      <span v-if="proposal" class="c4-muted" data-test="c4-proposal-base">{{ t.against(proposal.baseVersion) }}</span>
      <span v-if="proposal?.edits.length" class="c4-muted">{{ t.edits(proposal.edits.length) }}</span>
      <span class="spacer" />
      <button type="button" class="button quiet small" data-test="c4-editor-close" @click="editing.close()">
        {{ t.close }}
      </button>
    </header>
    <div class="segmented" role="group" :aria-label="t.editor">
      <button
        v-for="name in TABS"
        :key="name"
        type="button"
        :aria-pressed="tab === name"
        :data-test="`c4-tab-${name}`"
        @click="tab = name"
      >
        {{ t.tabs[name] }}
      </button>
    </div>
    <template v-if="state">
      <C4ElementForm v-if="tab === 'element'" :model="state.model" :selected-id="selectedId" @apply="editing.apply" />
      <C4RelationForm v-else-if="tab === 'relation'" :model="state.model" @apply="editing.apply" />
      <C4ViewForm v-else-if="tab === 'view'" :model="state.model" :view-id="viewId" @apply="editing.apply" />
      <C4ModelTools v-else :model="state.model" :tool="tab" @apply="editing.apply" @refuse="editing.refuse" />
    </template>
    <p v-if="refusal" class="c4-refusal" role="alert" data-test="c4-edit-refusal">{{ refusal }}</p>
    <div v-if="state?.affected.length" class="c4-affected" data-test="c4-affected">
      <span>{{ t.affected }}</span>
      <ul>
        <li v-for="id in state.affected" :key="id">{{ viewTitle(id) }}</li>
      </ul>
    </div>
    <footer class="control-row">
      <p v-if="outcome" class="c4-outcome" role="status" data-test="c4-outcome">{{ outcome }}</p>
      <span class="spacer" />
      <button
        type="button"
        class="button quiet small"
        :disabled="!proposal?.edits.length"
        data-test="c4-discard"
        @click="editing.begin()"
      >
        {{ t.discard }}
      </button>
      <button
        v-if="state?.stale"
        type="button"
        class="button quiet small"
        data-test="c4-rebase"
        @click="editing.rebase()"
      >
        {{ t.rebase }}
      </button>
      <button
        type="button"
        class="button small"
        :disabled="!proposal?.edits.length || state?.stale || editing.busy.value"
        data-test="c4-adopt"
        @click="editing.adopt()"
      >
        {{ t.adopt }}
      </button>
    </footer>
  </section>
</template>
