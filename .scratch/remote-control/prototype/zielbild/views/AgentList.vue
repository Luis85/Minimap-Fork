<script setup lang="ts">
/** Die Agenten des Projekts (E2). */
import RowButton from '../parts/RowButton.vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import StateWord from '../parts/StateWord.vue'
import { agentWord } from '../parts/words'
import { go, newId, projectName, s } from '../store'
function add() {
  const id = newId('agent')
  s.agents.push({ id, name: 'Neuer Agent', task: '', approved: false, abilities: [] })
  go('E3', id)
}
</script>

<template>
  <ScreenTop title="Agenten">{{ projectName(s.project) }}<template #end><UButton v-if="s.is.canStart && s.is.canApprove" icon="i-lucide-plus" color="neutral" variant="ghost" @click="add">Agent</UButton></template></ScreenTop>
  <ScreenBody>
    <p v-if="!s.is.canStart || !s.is.canApprove" class="p-4 text-muted">Zum Ändern am Rechner „Sessions starten“ und „Freigaben und Terminaleingaben“ erlauben.</p>
    <UEmpty v-if="!s.agents.length" title="Noch keine Agenten" description="Lege mit „Agent“ das erste Profil an." variant="naked" />
    <div class="p-2"><RowButton v-for="agent in s.agents" :key="agent.id" :title="agent.name" icon="i-lucide-bot" @click="go('E3', agent.id)"><StateWord :word="agentWord(agent)" quiet /><span class="basis-full">{{ agent.task || 'Noch keine Aufgabe' }}</span></RowButton></div></ScreenBody>
</template>
