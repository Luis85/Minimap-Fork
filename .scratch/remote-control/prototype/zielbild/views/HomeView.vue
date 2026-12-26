<script setup lang="ts">
/** Das Haus (H1): Projekt wählen. „Weiter, wo du warst“ führt mit einem Tipp zum letzten Chat zurück. */
import { computed, ref } from 'vue'
import GroupTitle from '../parts/GroupTitle.vue'
import RowButton from '../parts/RowButton.vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import { chatOf, chooseProject, projectName, s, waitingChats } from '../store'

const last = computed(() => (s.project ? chatOf(s.lastChat) : undefined))
const open = computed(() => s.projects.filter((project) => project.open))
const closed = computed(() => (s.is.canStart ? s.projects.filter((project) => !project.open) : []))
const opening = ref<string>()
const needs = (id: string) => waitingChats(id).length

function resume() {
  if (!last.value) return
  s.project = last.value.project
  s.way = [{ view: 'C1' }, { view: 'C3', id: last.value.id }]
}
function openClosed(id: string) {
  opening.value = id
  setTimeout(() => {
    opening.value = undefined
    chooseProject(id)
  }, 900)
}
</script>

<template>
  <ScreenTop title="Projekt wählen" root>Rechner „Büro“ · {{ s.is.offline ? 'getrennt' : 'verbunden' }}</ScreenTop>
  <ScreenBody>
    <div class="px-2 pb-6">
      <UButton v-if="last" block color="primary" variant="soft" class="mt-3 !justify-start text-left" icon="i-lucide-history" @click="resume">
        <span class="min-w-0 flex-1 py-1"><span class="block text-sm font-normal">Weiter, wo du warst</span><span class="block truncate">{{ last.title }} · {{ projectName(last.project) }}</span></span>
      </UButton>
      <UEmpty v-if="!open.length" icon="i-lucide-folder" title="Kein Projekt freigegeben" description="Öffne am Rechner ein Projekt oder gib dort eines für dieses Handy frei." variant="naked" />
      <GroupTitle v-if="open.length">Geöffnet</GroupTitle>
      <RowButton v-for="project in open" :key="project.id" :title="project.name" icon="i-lucide-folder-open" @click="chooseProject(project.id)">
        <span v-if="needs(project.id)" class="font-semibold text-warning">{{ needs(project.id) }} {{ needs(project.id) === 1 ? 'Chat braucht' : 'Chats brauchen' }} dich</span>
        <span v-else>nichts wartet</span>
        <span v-if="project.id === s.project">zuletzt gewählt</span>
      </RowButton>
      <RowButton v-if="open.length > 1" title="Alle Projekte" icon="i-lucide-layers" @click="chooseProject('all')">Chats, Inbox und Arbeitsstände gemischt</RowButton>
      <template v-if="closed.length">
        <GroupTitle>Nicht geöffnet</GroupTitle>
        <RowButton v-for="project in closed" :key="project.id" :title="project.name" icon="i-lucide-folder" @click="openClosed(project.id)">
          {{ opening === project.id ? 'Der Rechner öffnet das Projekt …' : 'Der Rechner öffnet es beim Antippen' }}
        </RowButton>
      </template>
    </div>
  </ScreenBody>
</template>
