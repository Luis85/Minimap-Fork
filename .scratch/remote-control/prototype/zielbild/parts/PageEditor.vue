<script setup lang="ts">
/** Ein Auftrag bezieht sich genau auf die sichtbare Fassung und Stelle. */
import { computed, ref } from 'vue'
import type { Pull } from '../data'
import { views } from '../map'
import { changedFields, displayed, latest, type Anchor, type Assignment, type Feedback, type Presentation } from '../studio-model'
import { activeAgents, authorFor, differences, draftKey, editOrder, locate, submit, whyWait, type reportFor } from '../studio'
import NativeField from './NativeField.vue'

const props = defineProps<{ pull: Pull; version: number; point: Anchor; report?: ReturnType<typeof reportFor> }>()
const book = props.pull.studio!
const initial = latest(book)
const scoped = !!props.point.flow && !!props.point.step
const app = props.report
const key = draftKey(props.version, props.point, app?.note.id)
book.drafts[key] ??= {
  ...props.point,
  observed: app?.note.observed ?? '',
  proposal: app?.note.proposal ?? '',
  justStep: scoped,
  change: { ...displayed(initial, props.point, scoped) },
  ...(app ? { fromApp: { id: app.note.id, version: app.version, width: app.note.width } } : {})
}
const entry = book.drafts[key]!
const prior = computed(() => displayed(initial, props.point, entry.justStep))
// Nur die eigenen Änderungen übertragen. Neuere Vorgaben an anderen Feldern bleiben bestehen.
function touched(draft: Feedback, base: Presentation) {
  return (
    draft.observed !== (app?.note.observed ?? '') ||
    draft.proposal !== (app?.note.proposal ?? '') ||
    Object.keys(changedFields(base, draft.change)).length > 0
  )
}
const earlier = computed(() => {
  for (const one of [...book.editions].reverse()) {
    if (one.number >= props.version) continue
    const oldKey = draftKey(one.number, props.point, app?.note.id)
    const old = book.drafts[oldKey]
    if (!old) continue
    const start = displayed(one, props.point, old.justStep)
    if (touched(old, start))
      return { number: one.number, oldKey, old, delta: changedFields(start, old.change), fields: differences(start, old.change) }
  }
})
const busy = computed(() => touched(entry, prior.value))
function restore() {
  if (!earlier.value || busy.value) return
  const { oldKey, old, delta } = earlier.value
  entry.observed = old.observed
  entry.proposal = old.proposal
  entry.justStep = old.justStep ?? false
  entry.change = { ...displayed(initial, props.point, entry.justStep), ...delta }
  delete book.drafts[oldKey]
}
const scope = computed({
  get: () => (entry.justStep ? 'step' : 'page'),
  set: (value: string) => {
    const original = prior.value
    entry.justStep = value === 'step'
    const next = prior.value
    const change = entry.change
    if (change.heading === original.heading) change.heading = next.heading
    if (change.hint === original.hint) change.hint = next.hint
    if (change.next === original.next) change.next = next.next
    if (!!change.questions === !!original.questions) change.questions = next.questions
  }
})
const agent = ref(book.agent ?? activeAgents.value[0]?.id)
const hasAgent = computed(() => activeAgents.value.some((a) => a.id === book.agent))
const author = computed(() => authorFor(book))
const mode = computed({
  get: () => (entry.change.questions ? 'needs-you' : 'all'),
  set: (filter: string) => (entry.change.questions = filter === 'needs-you')
})
const targets = ['H1', 'C1', 'B1', 'I1', 'E1'] as const
const allowed = !props.point.page.startsWith('Z') && !['R0', 'C8', 'B9'].includes(props.point.page)
const feedback = computed<Feedback>(() => {
  const change: Presentation = {
    heading: entry.change.heading.trim(),
    hint: entry.change.hint.trim(),
    next: entry.change.next,
    ...(entry.change.questions ? { questions: true } : {})
  }
  return { ...entry, observed: entry.observed.trim(), proposal: entry.proposal.trim(), change }
})
const request = computed<Assignment>(() => ({
  kind: 'design',
  version: props.version,
  agent: agent.value ?? '',
  feedback: feedback.value,
  order: editOrder(props.pull, props.version, feedback.value)
}))
const warning = computed(() => {
  const { heading, hint } = feedback.value.change
  if (latest(book).number !== props.version)
    return 'Eine neuere Fassung liegt vor. Öffne diese Stelle am PR erneut und übernimm deinen Entwurf.'
  if (heading.length > 60) return 'Kürze die Überschrift auf 60 Zeichen.'
  if (hint.length > 180) return 'Kürze den Hinweis auf 180 Zeichen.'
  if (!Object.keys(changedFields(prior.value, feedback.value.change)).length)
    return 'Ändere mindestens einen sichtbaren Teil der Seite.'
  return whyWait(props.pull, request.value)
})
function suggest() {
  entry.proposal = 'Den nächsten Schritt direkt auf der Seite erklären.'
  if (allowed)
    entry.change.hint =
      props.point.page === 'C1'
        ? 'Öffne eine Frage oder beginne unten einen neuen Chat.'
        : 'Wähle zuerst den Eintrag, den du gemeinsam prüfen möchtest.'
  else entry.change.heading = props.point.page === 'R0' ? 'Dein erstes Projekt einrichten' : 'Nächsten Schritt prüfen'
}
</script>

<template>
  <div class="grid min-w-0 gap-4">
    <p class="text-sm text-muted">{{ locate(point) }} · Fassung {{ version }}</p>
    <p v-if="app" class="text-sm" :class="app.version !== version ? 'text-warning' : 'text-muted'">
      Aus dem App-Beispiel zu Fassung {{ app.version }} · {{ app.note.width }} px.
      <template v-if="app.version !== version">Prüfe, ob die Beobachtung für Fassung {{ version }} noch gilt.</template>
    </p>
    <section v-if="earlier" class="grid gap-2">
      <h3 class="font-semibold text-highlighted">Entwurf aus Fassung {{ earlier.number }}</h3>
      <p v-if="earlier.old.observed && earlier.old.observed !== app?.note.observed" class="wrap-anywhere">
        {{ earlier.old.observed }}
      </p>
      <p v-if="earlier.old.proposal && earlier.old.proposal !== app?.note.proposal" class="wrap-anywhere">
        {{ earlier.old.proposal }}
      </p>
      <p v-for="[label, , now] in earlier.fields" :key="label" class="wrap-anywhere">{{ label }} · {{ now }}</p>
      <p class="text-sm text-muted">
        {{ busy ? 'Deine aktuellen Eingaben bleiben erhalten.' : 'Übernimm nur deine Änderungen und prüfe sie vor dem Auftrag.' }}
      </p>
      <UButton block variant="soft" :disabled="busy" @click="restore">Entwurf übernehmen</UButton>
    </section>
    <NativeField
      v-if="scoped"
      label="Gilt für"
      v-model="scope"
      :items="[
        { label: 'Nur dieser Schritt', value: 'step' },
        { label: 'Ganze Seite', value: 'page' }
      ]"
    />
    <NativeField label="Beobachtung" :rows="2" v-model="entry.observed" placeholder="Wo stockt es?" />
    <NativeField label="Verbesserungsidee" required :rows="2" v-model="entry.proposal" placeholder="Was soll leichter werden?" />
    <UButton
      v-if="!entry.proposal && !entry.change.heading && !entry.change.hint"
      variant="soft"
      icon="i-lucide-lightbulb"
      @click="suggest"
      >Beispiel einsetzen</UButton
    >
    <section class="grid gap-3">
      <h3 class="font-semibold text-highlighted">So soll es aussehen</h3>
      <p class="text-sm text-muted">Der Beispielagent setzt deine Vorgaben um. Leere Felder stellen die Vorlage wieder her.</p>
      <NativeField label="Überschrift" :rows="2" v-model="entry.change.heading" placeholder="Titel der App verwenden" />
      <NativeField
        v-if="point.page === 'C1'"
        label="Beim Öffnen"
        v-model="mode"
        :items="[
          { label: 'Alle Chats', value: 'all' },
          { label: 'Nur „Braucht dich“', value: 'needs-you' }
        ]"
      />
      <template v-if="allowed">
        <NativeField label="Hinweis" :rows="2" v-model="entry.change.hint" placeholder="Kurzer Hinweis auf der Seite" />
        <NativeField
          label="Direkter Weg"
          v-model="entry.change.next"
          :items="[
            { label: 'Kein zusätzlicher Weg', value: '' },
            ...targets.filter((id) => id !== point.page).map((id) => ({ label: views[id].name, value: id }))
          ]"
        />
      </template>
      <NativeField
        label="Agent"
        :disabled="!!author && hasAgent"
        v-model="agent"
        :items="[
          ...(!hasAgent && book.agent ? [{ value: book.agent, label: 'Agent neu wählen' }] : []),
          ...activeAgents.map((a) => ({ value: a.id, label: a.name }))
        ]"
      />
      <p v-if="author && hasAgent" class="text-sm text-muted">Weiter in „{{ author.title }}“. Der Auftrag bleibt am PR.</p>
      <p v-else-if="book.author" class="text-sm text-muted">
        Die bisherige Session ist nicht mehr verfügbar. Wähle einen Agenten für eine neue Session am PR.
      </p>
    </section>
    <details>
      <summary class="cursor-pointer py-3 font-semibold">Auftrag ansehen</summary>
      <p class="whitespace-pre-wrap wrap-anywhere">{{ request.order }}</p>
    </details>
    <p v-if="warning" role="status" class="text-sm text-muted">{{ warning }}</p>
    <UButton block :disabled="!!warning" @click="submit(pull, request)">Änderung beauftragen</UButton>
  </div>
</template>
