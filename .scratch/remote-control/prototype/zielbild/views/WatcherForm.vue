<script setup lang="ts">
/** Einen Watcher einrichten oder ändern (E6). Der Entwurf übersteht den Weg zur Freigabe des Agenten. */
import NativeField from '../parts/NativeField.vue'
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import { events, type Watcher } from '../data'
import BottomSheet from '../parts/BottomSheet.vue'
import ScreenDock from '../../../../../src/renderer/src/phone/components/frame/ScreenDock.vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import StateWord from '../parts/StateWord.vue'
import { watcherWords } from '../parts/words'
import { manageBlock, back, chatOf, go, here, inProject, newId, onSync, s, say } from '../store'

const known = computed(() => s.watchers.find((one) => inProject(one) && one.id === here.value.id))
if (known.value && s.watcherDraft.id !== known.value.id)
  s.watcherDraft = { id: known.value.id, event: known.value.event, agent: known.value.agent, prompt: known.value.prompt }
if (!known.value && (s.watcherDraft.id || !s.watcherDraft.event))
  s.watcherDraft = { id: undefined, event: here.value.id ?? 'ticket.created', agent: '', prompt: '' }
const draft = computed(() => s.watcherDraft)
const event = computed(() => events.find(({ id }) => id === draft.value.event))
const agent = computed(() => s.agents.find(({ id }) => id === draft.value.agent))
const tried = ref(false)
const confirming = ref(false)
const removing = ref(false)
const mayChange = computed(() => !manageBlock.value)
const content = useTemplateRef<HTMLElement>('content')
const complete = computed(
  () => mayChange.value && !!agent.value && !!draft.value.prompt.trim() && !!event.value && !event.value.locked
)
async function validate() {
  tried.value = true
  if (complete.value) return true
  await nextTick()
  const field = content.value?.querySelector<HTMLElement>('[aria-invalid="true"]')
  field?.focus({ preventScroll: true })
  field?.scrollIntoView({ block: 'center' })
  return false
}
async function check() {
  if ((await validate()) && agent.value?.approved) confirming.value = true
}
function pause() {
  if (!mayChange.value || !known.value) return
  known.value.state = 'paused'
  say('Watcher pausiert')
}
async function store(state: 'active' | 'paused') {
  if (!(await validate()) || !complete.value || (state === 'active' && !agent.value?.approved)) return
  const { event: on, agent: by, prompt } = draft.value
  if (known.value) Object.assign(known.value, { event: on, agent: by, prompt, state })
  else s.watchers.push({ id: newId('w'), project: s.project ?? 'shop', event: on, agent: by, prompt, state })
  const watcher = known.value ?? s.watchers.at(-1)!
  confirming.value = false
  s.watcherDraft = { id: undefined, event: '', agent: '', prompt: '' }
  say(state === 'active' ? 'Watcher ist aktiv' : 'Pausiert gesichert')
  back()
  if (state === 'active') {
    const activation = (watcher.activation ?? 0) + 1
    watcher.activation = activation
    onSync(() => {
      if (s.watchers.includes(watcher) && watcher.state === 'active' && watcher.activation === activation) hit(watcher)
    }, 4000)
  }
}
/** Der Treffer gehört zur bestätigten Fassung und nennt auch außerhalb des Shop-Beispiels sein tatsächliches Ereignis. */
function hit(watcher: Watcher) {
  const people = s.loadedProject === watcher.project ? s.agents : s.projectAgents[watcher.project]
  const actor = people?.find((one) => one.id === watcher.agent)
  const trigger = events.find((one) => one.id === watcher.event)
  if (!actor?.approved || !trigger || trigger.locked) {
    watcher.state = 'blocked'
    watcher.last = { at: 'gerade eben', reason: 'Ereignis oder Freigabe fehlt.' }
    return
  }
  const coupon = watcher.project === 'shop' && watcher.event === 'ticket.created' && actor.id === 'triage'
  const chat = newId('treffer')
  s.chats.unshift({
    id: chat,
    project: watcher.project,
    title: coupon ? actor.name + ': Gutschein einlösen' : trigger.title + ' · ' + actor.name,
    gist: trigger.detail,
    agentName: actor.name,
    watcher: watcher.id,
    status: 'needs-you',
    provider: 'Claude',
    age: 'gerade eben',
    model: 'Sonnet',
    context: 4,
    messages: [{ from: 'me', text: watcher.prompt }],
    request: {
      kind: 'question',
      text: coupon ? 'Gelten mehrere Gutscheine zugleich?' : (trigger.question ?? 'Soll ich einen Vorschlag ausarbeiten?'),
      options: ['Ja', 'Nein']
    }
  })
  if (coupon)
    s.chats[0]!.messages.push({
      from: 'agent',
      text: 'Im neuen Ticket „Gutschein einlösen“ fehlt, ob mehrere Gutscheine zugleich gelten.'
    })
  watcher.last = { at: 'gerade eben', chat }
  if (inProject(watcher)) say('Watcher · ' + trigger.title)
}
function remove() {
  if (!mayChange.value) return
  s.watchers = s.watchers.filter((one) => one !== known.value)
  back()
}
</script>

<template>
  <ScreenTop :title="known ? 'Watcher' : 'Neuer Watcher'"
    ><StateWord v-if="known" :word="watcherWords[known.state]" quiet
  /></ScreenTop>
  <ScreenBody role="region" aria-label="Angaben zum Watcher" :tabindex="mayChange ? undefined : 0">
    <div ref="content" class="grid gap-5 p-4">
      <p v-if="manageBlock" role="alert">{{ manageBlock }}</p>
      <section v-if="known?.last" class="flex items-center justify-between gap-2 rounded-lg border border-default bg-elevated p-3">
        <span>Letzter Treffer {{ known.last.at }}</span
        ><UButton v-if="known.last.chat && chatOf(known.last.chat)" variant="soft" @click="go('C3', known.last.chat)"
          >Session öffnen</UButton
        ><span v-else class="text-warning">{{ known.last.reason ?? 'Treffer nicht verfügbar' }}</span>
      </section>
      <UFormField label="Wenn"
        ><UButton
          block
          color="neutral"
          variant="outline"
          :disabled="!mayChange"
          class="!justify-between"
          trailing-icon="i-lucide-chevron-right"
          @click="go('E5')"
          >{{ event?.title }}</UButton
        ></UFormField
      >
      <NativeField
        label="Agent"
        required
        :disabled="!mayChange"
        :error="tried && !agent ? 'Wähle, wer den Chat führt.' : undefined"
        v-model="draft.agent"
        placeholder="Agent wählen"
        :items="s.agents.map((one) => ({ label: one.approved ? one.name : `${one.name} (nicht freigegeben)`, value: one.id }))"
      />
      <UAlert
        v-if="agent && !agent.approved && !s.is.serverMode"
        color="warning"
        variant="subtle"
        icon="i-lucide-lock"
        :title="`${agent.name} ist nicht freigegeben`"
        description="Ohne Freigabe beginnt kein Chat. Dein Entwurf bleibt stehen."
        :actions="[{ label: 'Agent ansehen', color: 'warning', variant: 'soft', onClick: () => go('E3', agent!.id) }]"
      />
      <NativeField
        label="Prompt"
        required
        :disabled="!mayChange"
        :error="tried && !draft.prompt.trim() ? 'Sag, was der Agent tun soll.' : undefined"
        v-model="draft.prompt"
        :rows="4"
        placeholder="Lies das neue Ticket und nenne offene Fragen."
      />
      <p class="text-sm text-muted">Jeder Treffer beginnt einen eigenen Chat.</p>
      <template v-if="known && mayChange">
        <UButton
          color="neutral"
          variant="outline"
          :disabled="!agent?.approved"
          @click="known.state === 'active' ? pause() : check()"
          >{{ known.state === 'active' ? 'Pausieren' : 'Fortsetzen' }}</UButton
        >
        <UButton color="error" variant="ghost" @click="removing = true">Löschen</UButton>
      </template>
    </div>
  </ScreenBody>
  <ScreenDock v-if="mayChange" class="form-actions grid"
    ><UButton block @click="check">{{ known ? 'Änderung prüfen' : 'Watcher aktivieren' }}</UButton
    ><UButton v-if="!known" block color="neutral" variant="outline" @click="store('paused')">Pausiert sichern</UButton></ScreenDock
  >
  <BottomSheet
    v-model:open="confirming"
    title="Watcher aktivieren?"
    :description="`Bei „${event?.title}“ beginnt ${agent?.name} von selbst einen Chat.`"
  >
    <p class="rounded-lg border border-default bg-muted p-3">{{ draft.prompt }}</p>
    <p class="mt-2 text-sm text-muted">Darf: {{ agent?.abilities.join(', ') || 'nur lesen' }}</p>
    <div class="mt-4 grid grid-cols-2 gap-2">
      <UButton :disabled="!complete || !agent?.approved" @click="store('active')">Aktivieren</UButton
      ><UButton color="neutral" variant="outline" @click="confirming = false">Zurück</UButton>
    </div>
  </BottomSheet>
  <BottomSheet v-model:open="removing" title="Watcher löschen?" description="Begonnene Chats laufen weiter."
    ><div class="grid grid-cols-2 gap-2">
      <UButton color="error" @click="remove">Löschen</UButton
      ><UButton color="neutral" variant="outline" @click="removing = false">Behalten</UButton>
    </div></BottomSheet
  >
</template>
