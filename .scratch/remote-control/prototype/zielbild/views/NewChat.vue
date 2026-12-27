<script setup lang="ts">
/** Ein neuer Chat (C4): Auftrag und die vier Vorgaben, die man vor dem Start ändern kann. */
import NativeField from '../parts/NativeField.vue'
import { computed, ref, toRefs, watch } from 'vue'
import { activity, providerFor, titleFrom, type Chat, type Message } from '../data'
import MessageBox from '../parts/MessageBox.vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import { agentBlock, assistant, contextFor, initialSelection, openEvidence } from '../first-project'

import { latest } from '../studio-model'
import {
  chatOf,
  folderOf,
  visiblePull,
  pullName,
  here,
  newId,
  projectName,
  pullOf,
  reply,
  s,
  say,
  startAccess,
  swap
} from '../store'

const source = computed(() => chatOf(here.value.id))
const project = s.project ?? 'shop'
const origin = pullOf(here.value.id)
const proof = computed(() => origin && contextFor(origin))
const atPull = origin?.studio && !origin.outcome
const unavailable = computed(
  () => atPull && (!origin || !visiblePull(origin) || origin.phase === 'done' || origin.project !== s.project)
)
const selected = ref(s.first?.selection ?? initialSelection())
// Die Eingabe auf C1 gehört nur zum freien Chat. Eine Fortsetzung trägt die Kennung ihrer Quelle.
const draftKey =
  atPull && origin
    ? 'pr-session-' + origin.id
    : origin
      ? 'follow-' + origin.id
      : source.value
        ? 'continue-' + source.value.id
        : here.value.id === 'idea'
          ? 'idea-' + project
          : 'new-' + project
s.startOptions[draftKey] ??= {
  place: source.value || origin ? 'worktree' : here.value.id === 'idea' ? 'idea' : 'main',
  access: startAccess() === 'Nur lesen' ? 'read' : 'ask',
  model: s.defaults.model,
  effort: 'Mittel',
  take: { message: true, answer: true, files: false }
}
const { place, access, model, effort, take } = toRefs(s.startOptions[draftKey]!)
const options = computed(() => {
  const chat = source.value
  if (!chat) return []
  return [
    { key: 'message' as const, label: 'Letzte Nachricht', text: chat.messages.findLast((one) => one.from === 'me')?.text },
    { key: 'answer' as const, label: 'Letzte Antwort', text: chat.messages.findLast((one) => one.from === 'agent')?.text },
    { key: 'files' as const, label: 'Geänderte Dateien', text: chat.changedFiles?.join(', ') }
  ].filter((one) => !!one.text)
})
const busy = computed(
  () =>
    place.value === 'main' &&
    s.chats.some((chat) => chat.project === project && folderOf(chat) === 'Hauptordner' && chat.status === 'running')
)
const places = [
  { label: 'Hauptordner', value: 'main' },
  { label: 'Neuer Worktree', value: 'worktree' },
  { label: 'Idee mit Draft-PR', value: 'idea' }
]
const rights = computed(() => [
  { label: 'Nur lesen', value: 'read' },
  { label: 'Erst fragen', value: 'ask' },
  ...(s.is.canApprove ? [{ label: 'Alles erlauben', value: 'all' }] : [])
])

watch(
  () => s.is.canApprove,
  (may) => {
    if (!may && access.value === 'all') access.value = 'ask'
  },
  { immediate: true }
)

function context(): Message[] {
  if (atPull && origin?.studio)
    return [{ from: 'tool', text: pullName(origin) + ' · Fassung ' + latest(origin.studio).number, detail: origin.studio.purpose }]
  if (origin && proof.value) {
    const chosen = proof.value.filter((row) => selected.value[row.key])
    return chosen.length
      ? [
          {
            from: 'tool',
            text: 'Übernommen aus PR #' + origin.number,
            transfer: { pull: origin.id, entries: chosen }
          }
        ]
      : []
  }
  const chat = source.value
  if (!chat) return []
  const fragments = options.value.filter((one) => take.value[one.key]).map((one) => one.text)
  return fragments.length ? [{ from: 'tool', text: 'Übernommen aus „' + chat.title + '“', detail: fragments.join('\n') }] : []
}

function start(text: string) {
  if (origin && !atPull && agentBlock.value) {
    s.drafts[draftKey] = text
    return say(agentBlock.value)
  }
  if (unavailable.value || (origin && !atPull && !proof.value)) {
    s.drafts[draftKey] = text
    return say('Die Quelle ist nicht mehr verfügbar. Prüfe den Projektzugriff.')
  }
  if (!s.is.canStart || (busy.value && access.value !== 'read')) {
    s.drafts[draftKey] = text
    return say('Wähle „Nur lesen“ oder einen neuen Worktree.')
  }
  if (s.is.offline) {
    s.drafts[draftKey] = text
    return say('Getrennt. Dein Text bleibt stehen.')
  }
  const idea = place.value === 'idea'
  const chat: Chat = {
    id: newId('chat'),
    project,
    title: titleFrom(text),
    gist: text,
    status: 'running',
    provider: providerFor(model.value),
    worktree: place.value === 'main' ? undefined : 'auftrag-' + (s.chats.length + 1),
    access: rights.value.find((one) => one.value === access.value)?.label ?? 'Erst fragen',
    age: 'gerade eben',
    model: model.value,
    effort: effort.value,
    agentName: !atPull && origin ? assistant.value?.name : undefined,
    pull: atPull ? origin?.id : undefined,
    context: 2,
    idea,
    parent: origin?.id ?? source.value?.id,
    messages: [...context(), { from: 'me', text }]
  }
  delete s.startOptions[draftKey]
  s.chats.unshift(chat)
  const added = s.chats[0]!
  swap('C3', chat.id)
  if (atPull && origin) {
    origin.activity = activity('Session gestartet · ' + chat.title)
    return reply(
      added,
      'Ich habe den Auftrag und die angegebene Fassung. Über den PR kannst du eine Änderung an einer Seite beauftragen.'
    )
  }
  if (origin && s.first) {
    s.first.followUp = chat.id
    s.first.selection = initialSelection()
    return reply(
      added,
      chat.messages.length > 1
        ? 'Ich habe den ausgewählten Stand übernommen. Welche Änderung sollen wir als Nächstes prüfen?'
        : 'Ich habe nur deinen neuen Auftrag bekommen. Was wollen wir als Nächstes prüfen?'
    )
  }
  reply(
    added,
    idea
      ? 'Ich habe den Plan angelegt. Eine Frage ist noch offen.'
      : 'Verstanden. Ich habe mir die Stelle angesehen und einen Vorschlag.',
    () => {
      added.status = 'needs-you'
      added.request = {
        kind: 'question',
        text: idea ? 'Für wen ist das zuerst gedacht?' : 'Soll ich es gleich umsetzen?',
        options: idea ? ['Neue Kunden', 'Stammkunden', 'Beide'] : ['Ja, umsetzen', 'Erst den Plan zeigen']
      }
    }
  )
}
</script>

<template>
  <ScreenTop
    :title="atPull ? 'Neue Session' : source ? 'In neuem Chat fortsetzen' : place === 'idea' ? 'Neue Idee' : 'Neuer Chat'"
    >{{ projectName(project) }}</ScreenTop
  >
  <ScreenBody>
    <div class="grid gap-3 p-4 pt-3 min-[365px]:gap-4">
      <section v-if="atPull && origin?.studio" class="grid gap-1">
        <h2 class="font-semibold">{{ pullName(origin) }} · {{ origin.title }}</h2>
        <p>Clickdummy · Fassung {{ latest(origin.studio).number }}</p>
        <p class="text-sm text-muted">
          Die Session erhält den Zweck und die Fassung. Rückmeldungen und andere Chats bleiben am PR.
        </p>
      </section>
      <section v-else-if="proof" class="grid gap-2">
        <h2 class="font-semibold text-highlighted">Was soll {{ assistant?.name }} übernehmen?</h2>
        <p class="text-sm text-muted">
          Der Agent erhält deine Auswahl und den Auftrag. Die anderen Nachrichten bleiben in ihren Chats.
        </p>
        <UCheckbox v-for="row in proof" :key="row.key" v-model="selected[row.key]" :label="row.label" :description="row.text" />
        <p v-if="!proof.some((row) => selected[row.key])" role="status" class="text-sm text-muted">
          Nur dein neuer Auftrag geht an den Agenten.
        </p>
        <details>
          <summary class="cursor-pointer py-3 font-semibold text-primary">Quellen ansehen</summary>
          <div class="grid gap-1">
            <UButton
              v-for="row of proof.filter((item, index, all) => all.findIndex((other) => other.source === item.source) === index)"
              :key="row.source"
              block
              color="neutral"
              variant="ghost"
              :icon="row.source === origin?.id ? 'i-lucide-git-pull-request' : 'i-lucide-message-circle'"
              @click="openEvidence(row.source, row.key)"
              >{{ row.source === origin?.id ? 'PR #' + origin?.number : chatOf(row.source)?.title }}</UButton
            >
          </div>
        </details>
        <p v-if="agentBlock" role="alert" class="text-warning">{{ agentBlock }}</p>
      </section>
      <p v-else-if="origin" role="alert" class="text-warning">Der Projektstand ist nicht mehr verfügbar. Prüfe den Zugriff.</p>
      <UAlert
        v-if="source"
        color="neutral"
        variant="subtle"
        icon="i-lucide-corner-down-right"
        :title="`Aus „${source.title}“`"
        description="Die fremde Session läuft unberührt weiter."
      />
      <div v-if="source" class="grid">
        <UCheckbox v-for="row of options" :key="row.key" v-model="take[row.key]" :label="row.label" :description="row.text" />
        <p v-if="!options.some((row) => take[row.key])" role="status" class="text-sm text-muted">
          Nur dein neuer Auftrag geht an den Agenten.
        </p>
      </div>
      <NativeField
        label="Arbeitsordner"
        :help="place === 'idea' ? 'Minimap legt einen eigenen Worktree an. Daraus wird ein Draft-PR.' : undefined"
        v-model="place"
        :items="atPull ? places.filter((item) => item.value === 'worktree') : places"
      />
      <UAlert
        v-if="busy"
        color="warning"
        variant="subtle"
        icon="i-lucide-users"
        title="Hier arbeitet schon ein Chat"
        description="Wähle „Nur lesen“ oder einen neuen Worktree."
        :actions="[{ label: 'Neuer Worktree', color: 'warning', variant: 'soft', onClick: () => (place = 'worktree') }]"
      />
      <NativeField
        label="Berechtigung"
        :help="access === 'all' ? 'Der Agent führt Befehle ohne Rückfrage mit deinen Rechten aus.' : undefined"
        v-model="access"
        :items="rights"
      />
      <NativeField label="Modell" v-model="model" :items="['Opus', 'Sonnet', 'GPT', 'Lokal']" />
      <NativeField label="Aufwand" v-model="effort" :items="['Niedrig', 'Mittel', 'Hoch']" />
    </div>
  </ScreenBody>
  <p v-if="!s.is.canStart" role="alert" class="p-4">Erlaube am Rechner „Sessions starten“.</p>
  <MessageBox
    v-else
    :place="draftKey"
    :blocked="
      origin && !atPull && agentBlock
        ? agentBlock
        : unavailable || (origin && !atPull && !proof)
          ? 'Prüfe den Zugriff auf das Projekt.'
          : busy && access !== 'read'
            ? 'Wähle „Nur lesen“ oder einen neuen Worktree.'
            : undefined
    "
    attach
    :access="rights.find((one) => one.value === access)?.label"
    :label="place === 'idea' ? 'Deine Idee' : 'Dein Auftrag'"
    @send="start"
  />
</template>
