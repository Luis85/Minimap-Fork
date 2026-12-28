<script setup lang="ts">
/** Dieselbe Vorschau am Plan und am Umsetzungsticket. Erst der Knopf startet eine Session. */
import { computed, ref } from 'vue'
import type { Pull, Ticket } from '../data'
import { here, pullName } from '../store'
import { activeAgents, changes, locate, preview, submit, whyWait } from '../studio'
import { edition, replay, type Assignment } from '../studio-model'
import NativeField from './NativeField.vue'
const props = defineProps<{ pull: Pull; ticket?: Ticket }>()
const book = props.pull.studio!
const source = edition(book, props.ticket?.source?.version ?? here.value.basis ?? book.accepted)!
const place = source.feedback
const page = place?.page ?? source.seen ?? 'C1'
const implementing = !!props.ticket
const list = computed(() => activeAgents.value.map(({ name, id }) => ({ label: name, value: id })))
const agent = ref(
  (implementing
    ? activeAgents.value.find((a) => a.abilities.includes('Dateien ändern'))
    : activeAgents.value.find((a) => a.abilities.includes('Tickets schreiben'))
  )?.id ??
    list.value[0]?.value ??
    ''
)
const checks = changes(book, source).map(([label, , now]) => label + ' · ' + now)
if (!implementing)
  book.plans[source.number] ??= {
    title: page + ' · ' + (place?.proposal || book.purpose),
    test: checks.length ? [place && locate(place), ...checks].filter(Boolean).join('\n') : book.purpose
  }
const plan = book.plans[source.number] ?? { title: '', test: '' }
const caption = 'Grundlage · ' + pullName(props.pull) + ' · Clickdummy · Fassung ' + source.number
const task = computed<Assignment>(() => {
  const ticket = props.ticket
  const order = [
    caption,
    place && locate(place),
    ticket ? 'In der App-Umgebung umsetzen und zur Prüfung vorlegen.' : 'Ein Umsetzungsticket mit diesem Prüfziel anlegen.',
    ticket?.title ?? plan.title,
    ticket?.criteria.map((c) => c.text).join('\n') ?? plan.test
  ]
    .filter(Boolean)
    .join('\n')
  return {
    agent: agent.value,
    version: source.number,
    order,
    ...(ticket ? { kind: 'implementation', ticket: ticket.id } : { kind: 'plan', plan })
  }
})
const problem = computed(() => whyWait(props.pull, task.value))
function show() {
  preview(props.pull, page, source.number, replay(source), true)
}
</script>
<template>
  <section class="grid min-w-0 gap-3">
    <h2 v-if="implementing" class="font-semibold text-highlighted">Umsetzung</h2>
    <p v-else>{{ caption }}</p>
    <p v-if="!ticket && source !== book.editions.at(-1)" class="text-sm text-warning">
      Es gibt eine neuere Fassung. Dieser Auftrag verwendet weiter die abgenommene Fassung {{ source.number }}.
    </p>
    <UButton v-if="!ticket" block variant="soft" icon="i-lucide-eye" @click="show">Abgenommene Fassung</UButton>
    <template v-if="!ticket">
      <NativeField label="Ticket" v-model="plan.title" :rows="2" required />
      <NativeField label="Prüfziel in der App" v-model="plan.test" required :rows="3" />
    </template>
    <NativeField label="Agent" v-model="agent" :items="list" />
    <details>
      <summary class="cursor-pointer py-3 font-semibold">Startauftrag ansehen</summary>
      <p class="whitespace-pre-wrap wrap-anywhere">{{ task.order }}</p>
    </details>
    <p class="text-sm text-muted">Nur als Beispiel. Die Session bleibt am PR. Es werden keine Dateien im Projekt geändert.</p>
    <p v-if="problem" role="status" class="text-warning">{{ problem }}</p>
    <UButton block :disabled="!!problem" @click="submit(pull, task)">{{
      implementing ? 'Umsetzung starten' : 'Planung starten'
    }}</UButton>
  </section>
</template>
