<script setup lang="ts">
/** Ein neuer Chat (C4): Auftrag und die vier Vorgaben, die man vor dem Start ändern kann. */
import NativeField from '../parts/NativeField.vue'
import { computed, ref, watch } from 'vue'
import type { Chat, Message } from '../data'
import MessageBox from '../parts/MessageBox.vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import { chatOf, folderOf, here, newId, projectName, reply, s, say, swap } from '../store'

const source = computed(() => chatOf(here.value.id))
const project = s.project ?? 'shop'
const place = ref(source.value ? 'worktree' : here.value.id === 'idea' ? 'idea' : 'main')
const access = ref(s.defaults.access === 'Nur lesen' ? 'read' : 'ask')
const model = ref(s.defaults.model)
const effort = ref('Mittel')
const take = ref({ message: true, answer: true, files: false })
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
  }
)

function context(): Message[] {
  const chat = source.value
  if (!chat) return []
  const message = chat.messages.findLast((one) => one.from === 'me')
  const answer = chat.messages.findLast((one) => one.from === 'agent')
  const files = chat.changedFiles?.join(', ')
  const selected = [take.value.message && message?.text, take.value.answer && answer?.text, take.value.files && files].filter(
    Boolean
  )
  return selected.length ? [{ from: 'tool', text: 'Übernommen aus „' + chat.title + '“', detail: selected.join('\n') }] : []
}

function start(text: string) {
  if (!s.is.canStart || (busy.value && access.value !== 'read')) {
    s.drafts['new-' + project] = text
    return say('Wähle „Nur lesen“ oder einen neuen Worktree.')
  }
  if (s.is.offline) {
    s.drafts['new-' + project] = text
    return say('Getrennt. Dein Text bleibt stehen.')
  }
  const idea = place.value === 'idea'
  const chat: Chat = {
    id: newId('chat'),
    project,
    title: text.length > 42 ? `${text.slice(0, 40)} …` : text,
    gist: text,
    status: 'running',
    provider: model.value === 'GPT' ? 'Codex' : model.value === 'Lokal' ? 'Ollama' : 'Claude',
    worktree: place.value === 'main' ? undefined : 'auftrag-' + (s.chats.length + 1),
    access: rights.value.find((one) => one.value === access.value)?.label ?? 'Erst fragen',
    age: 'gerade eben',
    model: model.value,
    context: 2,
    idea,
    messages: [...context(), { from: 'me', text }]
  }
  s.chats.unshift(chat)
  const added = s.chats[0]!
  swap('C3', chat.id)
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
  <ScreenTop :title="source ? 'In neuem Chat fortsetzen' : place === 'idea' ? 'Neue Idee' : 'Neuer Chat'">{{
    projectName(project)
  }}</ScreenTop>
  <ScreenBody>
    <div class="grid gap-3 p-4 pt-3 min-[365px]:gap-4">
      <UAlert
        v-if="source"
        color="neutral"
        variant="subtle"
        icon="i-lucide-corner-down-right"
        :title="`Aus „${source.title}“`"
        description="Die fremde Session läuft unberührt weiter."
      />
      <div v-if="source" class="grid">
        <UCheckbox v-model="take.message" label="Letzte Nachricht" />
        <UCheckbox v-model="take.answer" label="Letzte Antwort" />
        <UCheckbox v-if="source.changedFiles?.length" v-model="take.files" label="Geänderte Dateien" />
      </div>
      <NativeField
        label="Arbeitsordner"
        :help="place === 'idea' ? 'Minimap legt einen eigenen Worktree an. Daraus wird ein Draft-PR.' : undefined"
        v-model="place"
        :items="places"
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
    :place="'new-' + project"
    :blocked="busy && access !== 'read' ? 'Wähle „Nur lesen“ oder einen neuen Worktree.' : undefined"
    attach
    :access="rights.find((one) => one.value === access)?.label"
    :label="place === 'idea' ? 'Deine Idee' : 'Dein Auftrag'"
    @send="start"
  />
</template>
