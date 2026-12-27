<script setup lang="ts">
/** Das Haus (H1): Projekt wählen. „Weiter, wo du warst“ führt mit einem Tipp zum letzten Chat, Pull Request oder zur Unterhaltung zurück. */
import { computed, ref, onBeforeUnmount } from 'vue'
import GroupTitle from '../parts/GroupTitle.vue'
import RowButton from '../parts/RowButton.vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import { chooseProject, targetOf, go, pullName, projectName, s, waitingChats } from '../store'

const last = computed(() => {
  const item = s.last && targetOf(s.last)
  return item && open.value.some((project) => project.id === item.project) ? item : undefined
})
const lastKind = computed(() => {
  const item = last.value
  if (!item) return ''
  return 'branch' in item ? 'PR ' + pullName(item) : s.last?.view === 'I2' ? 'Inbox' : 'Chat'
})
const open = computed(() => (s.is.noProjects ? [] : s.projects.filter((project) => project.open)))
const closed = computed(() => (s.is.canStart && !s.is.noProjects ? s.projects.filter((project) => !project.open) : []))
const opening = ref<string>()
const failed = ref<string>()
let openingTimer: ReturnType<typeof setTimeout>
onBeforeUnmount(() => clearTimeout(openingTimer))
const needs = (id: string) => waitingChats(id).length

function resume() {
  if (!last.value || !s.last) return
  const { view, id } = s.last
  chooseProject(last.value.project)
  s.way = [{ view: view === 'C3' ? 'C1' : view === 'B2' ? 'B1' : 'I1' }]
  go(view, id)
}
function openClosed(id: string) {
  if (s.is.offline || opening.value) return
  failed.value = undefined
  opening.value = id
  openingTimer = setTimeout(() => {
    opening.value = undefined
    if (s.is.refuseOpen) {
      failed.value = id
      return
    }
    if (!s.is.offline && s.is.canStart && !s.is.noProjects) chooseProject(id)
  }, 900)
}
</script>

<template>
  <ScreenTop title="Projekte" root>
    <UIcon name="i-lucide-monitor" class="size-4" />Büro · {{ s.is.offline ? 'getrennt' : 'verbunden' }}
    <template #end><img class="mr-2 size-10" src="../../../../../docs/brand/minimap-logo-klein.svg" alt="Minimap" /></template>
  </ScreenTop>
  <ScreenBody>
    <div class="home px-2 pb-6">
      <p v-if="s.askProject" role="status" class="px-3 py-2 font-semibold text-primary">Wähle zuerst ein Projekt.</p>
      <button
        v-if="last"
        type="button"
        class="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-primary disabled:text-muted"
        :disabled="s.is.offline"
        @click="resume"
      >
        <UIcon name="i-lucide-history" class="size-5 shrink-0" />
        <span class="min-w-0 flex-1 text-sm"
          >Weiter, wo du warst · {{ lastKind
          }}<span class="block font-medium text-default">{{ projectName(last.project) }} · {{ last.title }}</span></span
        >
        <UIcon name="i-lucide-arrow-right" class="size-5 shrink-0" />
      </button>
      <UEmpty
        v-if="!open.length"
        icon="i-lucide-folder"
        title="Kein Projekt freigegeben"
        description="Öffne am Rechner ein Projekt oder gib dort eines für dieses Handy frei."
        variant="naked"
      />
      <GroupTitle v-if="open.length">Geöffnet <span>{{ open.length }}</span></GroupTitle>
      <RowButton
        v-for="project in open"
        :key="project.id"
        class="project-row"
        :title="project.name"
        icon="i-lucide-folder-open"
        @click="chooseProject(project.id)"
      >
        <span v-if="needs(project.id)" class="font-semibold text-warning"
          >{{ needs(project.id) }} {{ needs(project.id) === 1 ? 'Chat braucht' : 'Chats brauchen' }} dich</span
        >
        <span v-else>Kein Chat wartet</span>
        <span v-if="project.id === s.project">zuletzt gewählt</span>
      </RowButton>
      <template v-if="closed.length">
        <GroupTitle>Nicht geöffnet <span>{{ closed.length }}</span></GroupTitle>
        <RowButton
          v-for="project in closed"
          :key="project.id"
          :title="project.name"
          icon="i-lucide-folder"
          @click="openClosed(project.id)"
        >
          <span v-if="opening === project.id" role="status">Der Rechner öffnet das Projekt …</span>
          <span v-else-if="failed === project.id" role="alert" class="text-error"
            >Öffnen fehlgeschlagen. Prüfe den Ordner am Rechner und tippe erneut.</span
          >
        </RowButton>
        <p v-if="s.is.offline" class="px-3 text-sm text-muted">Getrennt. Verbinde den Rechner zum Öffnen.</p>
      </template>
    </div>
  </ScreenBody>
</template>
