<script setup lang="ts">
/** Ein Agent (E3). Jede Änderung nimmt die Freigabe zurück; sie gilt genau der gezeigten Fassung. */
import NativeField from '../parts/NativeField.vue'
import { computed, ref } from 'vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import StateWord from '../parts/StateWord.vue'
import { agentWord } from '../parts/words'
import { back, here, s, say } from '../store'

const agent = computed(() => s.agents.find(({ id }) => id === here.value.id)!)
const draft = ref({ name: agent.value.name, task: agent.value.task, abilities: [...agent.value.abilities] })
const changed = computed(() => JSON.stringify(draft.value) !== JSON.stringify({ name: agent.value.name, task: agent.value.task, abilities: agent.value.abilities }))
const mayChange = computed(() => s.is.canStart && s.is.canApprove)
const abilities = ['Tickets schreiben', 'Dateien ändern', 'Befehle ausführen']
const more = computed(() => draft.value.abilities.filter((one) => !agent.value.abilities.includes(one)))
const toggle = (one: string) => (draft.value.abilities = draft.value.abilities.includes(one) ? draft.value.abilities.filter((other) => other !== one) : [...draft.value.abilities, one])
function save() {
  Object.assign(agent.value, { ...draft.value, abilities: [...draft.value.abilities], approved: false })
  for (const watcher of s.watchers) {
    if (watcher.project === s.project && watcher.agent === agent.value.id) watcher.state = 'blocked'
  }
  say('Gesichert. Gib den Agenten noch frei.')
}
function approve() {
  agent.value.approved = true
  for (const watcher of s.watchers) {
    if (watcher.project === s.project && watcher.agent === agent.value.id && watcher.state === 'blocked') watcher.state = 'paused'
  }
  say(`${agent.value.name} ist freigegeben`)
  back()
}
</script>

<template>
  <ScreenTop :title="agent.name"><StateWord :word="agentWord(agent)" quiet /></ScreenTop>
  <ScreenBody>
    <div class="grid gap-5 p-4">
      <p v-if="!mayChange" role="alert">Erlaube am Rechner „Sessions starten“ und „Freigaben und Terminaleingaben“.</p>
      <NativeField label="Name" v-model="draft.name" :disabled="!mayChange" />
      <NativeField label="Aufgabe" v-model="draft.task" :rows="3" :disabled="!mayChange" />
      <section><h2 class="font-semibold text-highlighted">Darf</h2><UCheckbox v-for="one in abilities" :key="one" :label="one" :model-value="draft.abilities.includes(one)" :disabled="!mayChange" @update:model-value="toggle(one)" /></section>
      <UAlert v-if="more.length" color="warning" variant="subtle" icon="i-lucide-shield-alert" title="Der Agent darf danach mehr" :description="more.join(', ')" />
      <p class="text-sm text-muted">Zeichen, Farbe und Löschen gehen am Rechner.</p>
    </div>
  </ScreenBody>
  <div v-if="mayChange" class="grid border-t border-default p-3"><UButton v-if="changed" @click="save">Sichern</UButton><UButton v-else-if="!agent.approved" @click="approve">Freigeben</UButton><p v-else class="py-2 text-center text-sm text-muted">Freigegeben in dieser Fassung</p></div>
</template>
