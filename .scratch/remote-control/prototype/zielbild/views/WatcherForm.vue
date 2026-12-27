<script setup lang="ts">
/** Einen Watcher einrichten oder ändern (E6). Der Entwurf übersteht den Weg zur Freigabe des Agenten. */
import NativeField from '../parts/NativeField.vue'
import { computed, ref } from 'vue'
import { events } from '../data'
import BottomSheet from '../parts/BottomSheet.vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import StateWord from '../parts/StateWord.vue'
import { watcherWords } from '../parts/words'
import { back, chatOf, go, here, newId, s, say } from '../store'

const known = computed(() => s.watchers.find(({ id }) => id === here.value.id))
if (known.value && s.watcherDraft.id !== known.value.id) s.watcherDraft = { id: known.value.id, event: known.value.event, agent: known.value.agent, prompt: known.value.prompt }
if (!known.value && (s.watcherDraft.id || !s.watcherDraft.event)) s.watcherDraft = { id: undefined, event: here.value.id ?? 'ticket.created', agent: '', prompt: '' }
const draft = computed(() => s.watcherDraft)
const event = computed(() => events.find(({ id }) => id === draft.value.event))
const agent = computed(() => s.agents.find(({ id }) => id === draft.value.agent))
const tried = ref(false)
const confirming = ref(false)
const removing = ref(false)
const mayChange = computed(() => s.is.canApprove && s.is.canStart && !s.is.serverMode)
const complete = computed(() => mayChange.value && !!draft.value.agent && !!draft.value.prompt.trim())
function check() {
  tried.value = true
  if (complete.value && agent.value?.approved) confirming.value = true
}
function store(state: 'active' | 'paused') {
  tried.value = true
  if (!complete.value || (state === 'active' && !agent.value?.approved)) return
  const { event: on, agent: by, prompt } = draft.value
  if (known.value) Object.assign(known.value, { event: on, agent: by, prompt, state })
  else s.watchers.push({ id: newId('w'), project: s.project ?? 'shop', event: on, agent: by, prompt, state })
  const watcher = known.value ?? s.watchers.at(-1)!
  confirming.value = false
  s.watcherDraft = { id: undefined, event: '', agent: '', prompt: '' }
  say(state === 'active' ? 'Watcher ist aktiv' : 'Pausiert gesichert')
  back()
  if (state === 'active') setTimeout(() => hit(watcher.id), 4000)
}
/** Ein Beispieltreffer, damit sich der Weg bis zum Chat ansehen lässt. */
function hit(id: string) {
  const watcher = s.watchers.find((one) => one.id === id)
  if (!watcher || watcher.state !== 'active') return
  const chat = newId('treffer')
  s.chats.unshift({ id: chat, project: watcher.project, title: 'Triage: Gutschein einlösen', gist: 'Vom Watcher begonnen', status: 'needs-you', provider: 'Claude', age: 'gerade eben', model: 'Sonnet', context: 4, messages: [{ from: 'me', text: watcher.prompt }, { from: 'agent', text: 'Im neuen Ticket „Gutschein einlösen“ fehlt, ob mehrere Gutscheine zugleich gelten.' }], request: { kind: 'question', text: 'Gelten mehrere Gutscheine zugleich?', options: ['Ja', 'Nein'] } })
  watcher.last = { at: 'gerade eben', chat }
  say('Watcher: ein neuer Treffer')
}
function remove() {
  s.watchers = s.watchers.filter((one) => one !== known.value)
  back()
}
</script>

<template>
  <ScreenTop :title="known ? 'Watcher' : 'Neuer Watcher'"><StateWord v-if="known" :word="watcherWords[known.state]" quiet /></ScreenTop>
  <ScreenBody>
    <div class="grid gap-5 p-4">
      <p v-if="!mayChange" role="alert">{{ s.is.serverMode ? 'Zum Ändern den Rechner mit Fenster verwenden.' : 'Erlaube am Rechner „Sessions starten“ und „Freigaben und Terminaleingaben“.' }}</p>
      <section v-if="known?.last" class="flex items-center justify-between gap-2 rounded-lg border border-default bg-elevated p-3"><span>Letzter Treffer {{ known.last.at }}</span><UButton v-if="known.last.chat && chatOf(known.last.chat)" variant="soft" @click="go('C3', known.last.chat)">Session öffnen</UButton><span v-else class="text-warning">nicht gestartet</span></section>
      <UFormField label="Wenn"><UButton block color="neutral" variant="outline" :disabled="!mayChange" class="!justify-between" trailing-icon="i-lucide-chevron-right" @click="go('E5')">{{ event?.title }}</UButton></UFormField>
      <NativeField label="Agent" :disabled="!mayChange" :error="tried && !draft.agent ? 'Wähle, wer den Chat führt.' : undefined" v-model="draft.agent" placeholder="Agent wählen" :items="s.agents.map((one) => ({ label: one.approved ? one.name : `${one.name} (nicht freigegeben)`, value: one.id }))" />
      <UAlert v-if="agent && !agent.approved && !s.is.serverMode" color="warning" variant="subtle" icon="i-lucide-lock" :title="`${agent.name} ist nicht freigegeben`" description="Ohne Freigabe beginnt kein Chat. Dein Entwurf bleibt stehen." :actions="[{ label: 'Agent ansehen', color: 'warning', variant: 'soft', onClick: () => go('E3', agent!.id) }]" />
      <NativeField label="Prompt" :disabled="!mayChange" :error="tried && !draft.prompt.trim() ? 'Sag, was der Agent tun soll.' : undefined" v-model="draft.prompt" :rows="4" placeholder="Lies das neue Ticket und nenne offene Fragen." />
      <p class="text-sm text-muted">Jeder Treffer beginnt einen eigenen Chat.</p>
      <template v-if="known && mayChange">
        <UButton color="neutral" variant="outline" :disabled="!agent?.approved" @click="known.state = known.state === 'active' ? 'paused' : 'active'">{{ known.state === 'active' ? 'Pausieren' : 'Fortsetzen' }}</UButton>
        <UButton color="error" variant="ghost" @click="removing = true">Löschen</UButton>
      </template>
    </div>
  </ScreenBody>
  <div v-if="mayChange" class="grid gap-2 border-t border-default p-3"><UButton block @click="check">{{ known ? 'Änderung prüfen' : 'Watcher aktivieren' }}</UButton><UButton v-if="!known" block color="neutral" variant="outline" @click="store('paused')">Pausiert sichern</UButton></div>
  <BottomSheet v-model:open="confirming" title="Watcher aktivieren?" :description="`Bei „${event?.title}“ beginnt ${agent?.name} von selbst einen Chat.`">
    <p class="rounded-lg border border-default bg-muted p-3">{{ draft.prompt }}</p><p class="mt-2 text-sm text-muted">Darf: {{ agent?.abilities.join(', ') || 'nur lesen' }}</p>
    <div class="mt-4 grid grid-cols-2 gap-2"><UButton @click="store('active')">Aktivieren</UButton><UButton color="neutral" variant="outline" @click="confirming = false">Zurück</UButton></div>
  </BottomSheet>
  <BottomSheet v-model:open="removing" title="Watcher löschen?" description="Begonnene Chats laufen weiter."><div class="grid grid-cols-2 gap-2"><UButton color="error" @click="remove">Löschen</UButton><UButton color="neutral" variant="outline" @click="removing = false">Behalten</UButton></div></BottomSheet>
</template>
