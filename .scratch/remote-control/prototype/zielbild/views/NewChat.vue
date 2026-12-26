<script setup lang="ts">
/** Ein neuer Chat (C4): Auftrag und die vier Vorgaben, die man vor dem Start ändern kann. */
import { computed, ref } from 'vue'
import type { Chat } from '../data'
import MessageBox from '../parts/MessageBox.vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import { chatOf, here, newId, projectName, reply, s, say, swap } from '../store'

const source = computed(() => chatOf(here.value.id))
const project = ref(s.project === 'all' || !s.project ? 'shop' : s.project)
const place = ref(source.value ? 'worktree' : here.value.id === 'idea' ? 'idea' : 'main')
const access = ref('ask')
const model = ref('Opus')
const take = ref({ message: true, answer: true, files: false })
const busy = computed(() => place.value === 'main' && s.chats.some((chat) => chat.project === project.value && chat.status === 'running'))
const places = [
  { label: 'Arbeitsordner', value: 'main' },
  { label: 'Neuer Worktree', value: 'worktree' },
  { label: 'Idee mit Draft-PR', value: 'idea' }
]
const rights = computed(() => [
  { label: 'Nur lesen', value: 'read' },
  { label: 'Erst fragen', value: 'ask' },
  ...(s.is.canApprove ? [{ label: 'Alles erlauben', value: 'all' }] : [])
])
if (!s.drafts['new'] && here.value.id === 'idea') s.drafts['new'] = ''

function start(text: string) {
  if (s.is.offline) {
    s.drafts['new'] = text
    return say('Getrennt. Dein Text bleibt stehen.')
  }
  const idea = place.value === 'idea'
  const chat: Chat = {
    id: newId('chat'),
    project: project.value,
    title: text.length > 42 ? `${text.slice(0, 40)} …` : text,
    gist: text,
    status: 'running',
    provider: 'Claude',
    age: 'gerade eben',
    model: model.value,
    context: 2,
    idea,
    messages: [{ from: 'me', text }]
  }
  s.chats.unshift(chat)
  const added = s.chats[0]!
  s.lastChat = chat.id
  if (s.project !== 'all') s.project = project.value
  swap('C3', chat.id)
  reply(added, idea ? 'Ich habe den Plan angelegt. Eine Frage ist noch offen.' : 'Verstanden. Ich habe mir die Stelle angesehen und einen Vorschlag.', () => {
    added.status = 'needs-you'
    added.request = { kind: 'question', text: idea ? 'Für wen ist das zuerst gedacht?' : 'Soll ich es gleich umsetzen?', options: idea ? ['Neue Kunden', 'Stammkunden', 'Beide'] : ['Ja, umsetzen', 'Erst den Plan zeigen'] }
  })
}
</script>

<template>
  <ScreenTop :title="source ? 'In neuem Chat fortsetzen' : place === 'idea' ? 'Neue Idee' : 'Neuer Chat'">{{ projectName(project) }}</ScreenTop>
  <ScreenBody>
    <div class="grid gap-4 p-4">
      <UAlert v-if="source" color="neutral" variant="subtle" icon="i-lucide-corner-down-right" :title="`Aus „${source.title}“`" description="Die fremde Session läuft unberührt weiter." />
      <div v-if="source" class="grid">
        <UCheckbox v-model="take.message" label="Letzte Nachricht" />
        <UCheckbox v-model="take.answer" label="Letzte Antwort" />
        <UCheckbox v-model="take.files" label="Geänderte Dateien" />
      </div>
      <UFormField v-if="s.project === 'all'" label="Projekt">
        <USelect v-model="project" portal="#phone" :items="s.projects.filter((one) => one.open).map((one) => ({ label: one.name, value: one.id }))" />
      </UFormField>
      <UFormField label="Arbeitsordner" :help="place === 'idea' ? 'Minimap legt einen eigenen Worktree an. Daraus wird ein Draft-PR.' : undefined">
        <USelect v-model="place" portal="#phone" :items="places" />
      </UFormField>
      <UAlert v-if="busy" color="warning" variant="subtle" icon="i-lucide-users" title="Hier arbeitet schon ein Chat" description="Der neue teilt sich den Ordner. Mit einem neuen Worktree kommen sie sich nicht in die Quere." :actions="[{ label: 'Neuer Worktree', color: 'warning', variant: 'soft', onClick: () => (place = 'worktree') }]" />
      <UFormField label="Berechtigung" :help="access === 'all' ? 'Der Agent führt Befehle ohne Rückfrage mit deinen Rechten aus.' : undefined">
        <USelect v-model="access" portal="#phone" :items="rights" />
      </UFormField>
      <UFormField label="Modell"><USelect v-model="model" portal="#phone" :items="['Opus', 'Sonnet', 'GPT', 'Gemini']" /></UFormField>
    </div>
  </ScreenBody>
  <MessageBox place="new" attach :label="place === 'idea' ? 'Beschreib deine Idee' : 'Was soll der Agent tun?'" @send="start" />
</template>
