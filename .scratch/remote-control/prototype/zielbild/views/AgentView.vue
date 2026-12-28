<script setup lang="ts">
/** Ein Agent (E3). Jede Änderung nimmt die Freigabe zurück; sie gilt genau der gezeigten Fassung. */
import NativeField from '../parts/NativeField.vue'
import { computed, nextTick, onBeforeUnmount, ref, useTemplateRef } from 'vue'
import ScreenDock from '../../../../../src/renderer/src/phone/components/frame/ScreenDock.vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import StateWord from '../parts/StateWord.vue'
import { agentWord } from '../parts/words'
import { manageBlock, back, here, s, say } from '../store'

const agent = computed(() => s.agents.find(({ id }) => id === here.value.id)!)
const original = agent.value
const projectAgents = s.agents
const content = useTemplateRef<HTMLElement>('content')
const tried = ref(false)
onBeforeUnmount(() => {
  if (original.name) return
  const position = projectAgents.indexOf(original)
  if (position >= 0) projectAgents.splice(position, 1)
  s.future = s.future.filter((item) => item.id !== original.id)
})
const draft = ref({ name: agent.value.name, task: agent.value.task, abilities: [...agent.value.abilities] })
const changed = computed(
  () =>
    JSON.stringify(draft.value) !==
    JSON.stringify({ name: agent.value.name, task: agent.value.task, abilities: agent.value.abilities })
)
const mayChange = computed(() => !manageBlock.value)
const nameError = computed(() => {
  if (!tried.value) return
  const name = draft.value.name.trim()
  if (!name) return 'Name fehlt.'
  if (s.agents.some((item) => item.id !== original.id && item.name.toLowerCase() === name.toLowerCase()))
    return 'Der Name ist in diesem Projekt schon vergeben.'
})
const taskError = computed(() =>
  tried.value && new TextEncoder().encode(draft.value.task).length > 65_536
    ? 'Die Aufgabe ist zu lang. Kürze den Text vor dem Sichern.'
    : undefined
)
const abilities = ['Tickets schreiben', 'Dateien ändern', 'Befehle ausführen']
const more = computed(() => draft.value.abilities.filter((one) => !agent.value.abilities.includes(one)))
const toggle = (one: string) =>
  (draft.value.abilities = draft.value.abilities.includes(one)
    ? draft.value.abilities.filter((other) => other !== one)
    : [...draft.value.abilities, one])
async function save() {
  if (!mayChange.value) return
  tried.value = true
  if (nameError.value || taskError.value) {
    await nextTick()
    const field = content.value?.querySelector<HTMLElement>('[aria-invalid="true"]')
    field?.focus({ preventScroll: true })
    field?.scrollIntoView({ block: 'center' })
    return
  }
  draft.value.name = draft.value.name.trim()
  tried.value = false
  Object.assign(agent.value, { ...draft.value, abilities: [...draft.value.abilities], approved: false })
  for (const watcher of s.watchers) {
    if (watcher.project === s.project && watcher.agent === agent.value.id) watcher.state = 'blocked'
  }
  say('Gesichert. Gib den Agenten noch frei.')
}
function approve() {
  if (!mayChange.value || changed.value || !agent.value.name) return
  agent.value.approved = true
  for (const watcher of s.watchers) {
    if (watcher.project === s.project && watcher.agent === agent.value.id && watcher.state === 'blocked') watcher.state = 'paused'
  }
  say(`${agent.value.name} ist freigegeben`)
  back()
}
</script>

<template>
  <ScreenTop :title="agent.name || 'Neuer Agent'"><StateWord :word="agentWord(agent)" quiet /></ScreenTop>
  <ScreenBody role="region" aria-label="Angaben zum Agenten" :tabindex="mayChange ? undefined : 0">
    <div ref="content" class="grid gap-5 p-4">
      <p v-if="manageBlock" role="alert">{{ manageBlock }}</p>
      <NativeField label="Name" v-model="draft.name" required :error="nameError" :disabled="!mayChange" />
      <NativeField label="Aufgabe" v-model="draft.task" :error="taskError" :rows="3" :disabled="!mayChange" />
      <section>
        <h2 class="font-semibold text-highlighted">Darf</h2>
        <UCheckbox
          v-for="one in abilities"
          :key="one"
          :label="one"
          :model-value="draft.abilities.includes(one)"
          :disabled="!mayChange"
          @update:model-value="toggle(one)"
        />
      </section>
      <UAlert
        v-if="more.length"
        color="warning"
        variant="subtle"
        icon="i-lucide-shield-alert"
        title="Der Agent darf danach mehr"
        :description="more.join(', ')"
      />
      <p class="text-sm text-muted">Zeichen, Farbe und Löschen gehen am Rechner.</p>
    </div>
  </ScreenBody>
  <ScreenDock v-if="mayChange" class="form-actions grid">
    <UButton v-if="changed || !agent.name" @click="save">Sichern</UButton
    ><UButton v-else-if="!agent.approved" @click="approve">Freigeben</UButton>
    <p v-else class="py-2 text-center text-sm text-muted">Freigegeben in dieser Fassung</p>
  </ScreenDock>
</template>
