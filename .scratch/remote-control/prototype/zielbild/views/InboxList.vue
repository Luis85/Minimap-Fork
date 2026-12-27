<script setup lang="ts">
/** Die Inbox (I1): Unterhaltungen mit Agenten, zuerst was dich braucht. */
import NativeField from '../parts/NativeField.vue'
import { computed, ref } from 'vue'
import type { Thread } from '../data'
import GroupTitle from '../parts/GroupTitle.vue'
import MessageBox from '../parts/MessageBox.vue'
import RowButton from '../parts/RowButton.vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import { go, inProject, newId, projectName, s, say } from '../store'

const agent = ref('Planer')
const threads = computed(() => s.threads.filter(inProject))
const groups = computed(() =>
  [
    { title: 'Braucht dich', threads: threads.value.filter(({ needsYou }) => needsYou) },
    { title: 'Unterhaltungen', threads: threads.value.filter(({ needsYou }) => !needsYou) }
  ].filter((group) => group.threads.length)
)
function begin(text: string) {
  const project = s.project
  if (!project) return
  const thread: Thread = { project, id: newId('brief'), title: text.slice(0, 40), agent: agent.value, needsYou: false, letters: [{ from: 'Du', text, reach: 'local' }] }
  s.threads.push(thread)
  go('I2', thread.id)
}
</script>

<template>
  <ScreenTop :project="projectName(s.project)" title="Inbox" root>
    <template v-if="s.project" #end><UButton color="neutral" variant="ghost" :icon="s.sharing[s.project] ? 'i-lucide-cloud-check' : 'i-lucide-share-2'" @click="go('I3')">{{ s.sharing[s.project] ? 'Geteilt' : 'Teilen' }}</UButton></template>
  </ScreenTop>
  <ScreenBody>
    <UEmpty v-if="!threads.length" class="mt-8" icon="i-lucide-inbox" title="Nichts in der Inbox" description="Hier fragen dich Agenten, wenn sie etwas entschieden haben möchten." variant="naked" />
    <div class="px-2 pb-4">
      <section v-for="group in groups" :key="group.title">
        <GroupTitle>{{ group.title }}</GroupTitle>
        <RowButton v-for="thread in group.threads" :key="thread.id" :title="thread.title" icon="i-lucide-bot" @click="go('I2', thread.id)">
          <span>{{ thread.agent }}</span><span class="basis-full">{{ thread.letters.at(-1)?.text }}</span>
        </RowButton>
      </section>
    </div>
  </ScreenBody>
  <MessageBox v-if="s.is.canStart" :place="'inbox-' + s.project" label="Neue Nachricht" @send="s.is.offline ? say('Getrennt. Bitte später senden.') : begin($event)">
    <template #tools><NativeField v-model="agent" label="Agent" compact :items="s.agents.map(({ name }) => name)" class="w-32" /></template>
  </MessageBox>
  <p v-else class="border-t border-default p-3 text-sm text-muted">Dieses Handy liest nur mit. Antworten braucht „Sessions starten“ am Rechner.</p>
</template>
