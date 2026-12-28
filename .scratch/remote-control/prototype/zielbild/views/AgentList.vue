<script setup lang="ts">
/** Die Agenten des Projekts (E2). */
import RowButton from '../parts/RowButton.vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import StateWord from '../parts/StateWord.vue'
import { agentWord } from '../parts/words'
import { manageBlock, go, newId, projectName, s } from '../store'
function add() {
  if (manageBlock.value) return
  const id = newId('agent')
  s.agents.push({ id, name: '', task: '', approved: false, abilities: [] })
  go('E3', id)
}
</script>

<template>
  <ScreenTop title="Agenten"
    >{{ projectName(s.project)
    }}<template #end
      ><UButton v-if="!manageBlock" icon="i-lucide-plus" color="neutral" variant="ghost" @click="add">Agent</UButton></template
    ></ScreenTop
  >
  <ScreenBody>
    <p v-if="manageBlock" class="p-4 text-muted">{{ manageBlock }}</p>
    <UEmpty
      v-if="!s.agents.length"
      title="Noch keine Agenten"
      description="Lege mit „Agent“ das erste Profil an."
      variant="naked"
    />
    <div class="p-2">
      <RowButton v-for="agent in s.agents" :key="agent.id" :title="agent.name" icon="i-lucide-bot" @click="go('E3', agent.id)"
        ><StateWord :word="agentWord(agent)" quiet /><span class="basis-full">{{
          agent.task || 'Noch keine Aufgabe'
        }}</span></RowButton
      >
    </div></ScreenBody
  >
</template>
