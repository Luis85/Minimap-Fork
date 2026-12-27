<script setup lang="ts">
/** Die Watcher des Projekts (E4) mit Stand und letztem Treffer. */
import { events } from '../data'
import RowButton from '../parts/RowButton.vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import StateWord from '../parts/StateWord.vue'
import { watcherWords } from '../parts/words'
import { go, inProject, projectName, s } from '../store'
const eventName = (id: string) => events.find((one) => one.id === id)?.title ?? id
const agentName = (id: string) => s.agents.find((one) => one.id === id)?.name ?? id
</script>

<template>
  <ScreenTop title="Watcher">{{ projectName(s.project) }}<template #end><UButton icon="i-lucide-plus" color="neutral" variant="ghost" :disabled="!s.is.canStart || !s.is.canApprove || s.is.serverMode" @click="go('E5')">Watcher</UButton></template></ScreenTop>
  <ScreenBody>
    <p v-if="s.is.serverMode" class="p-4 text-muted">Zum Ändern den Rechner mit Fenster verwenden.</p>
    <p v-else-if="!s.is.canStart || !s.is.canApprove" class="p-4 text-muted">Am Rechner „Sessions starten“ und „Freigaben und Terminaleingaben“ erlauben.</p>
    <UEmpty v-if="!s.watchers.some(inProject)" class="mt-8" icon="i-lucide-eye" title="Noch kein Watcher" description="Ein Watcher beginnt bei einem Ereignis von selbst einen Chat, auch wenn dein Handy aus ist." variant="naked" :actions="s.is.canStart && s.is.canApprove && !s.is.serverMode ? [{ label: 'Ereignis wählen', onClick: () => go('E5') }] : []" />
    <div class="p-2"><RowButton v-for="watcher in s.watchers.filter(inProject)" :key="watcher.id" :title="`${eventName(watcher.event)} · ${agentName(watcher.agent)}`" icon="i-lucide-eye" @click="go('E6', watcher.id)"><StateWord :word="watcherWords[watcher.state]" quiet /><span>{{ watcher.last ? `letzter Treffer ${watcher.last.at}` : 'noch kein Treffer' }}</span></RowButton></div>
  </ScreenBody>
</template>
