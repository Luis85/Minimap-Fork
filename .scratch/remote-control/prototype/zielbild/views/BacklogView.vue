<script setup lang="ts">
/** Das Backlog mit seinen drei Bereichen: Arbeitsstände (B1), Planung (B5) und Feature-Backlog (B3). */
import { computed, ref } from 'vue'
import type { Feature, PullPhase } from '../data'
import type { ViewId } from '../map'
import GroupTitle from '../parts/GroupTitle.vue'
import RowButton from '../parts/RowButton.vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import StateWord from '../parts/StateWord.vue'
import { checkWords } from '../parts/words'
import { go, here, inProject, newId, projectName, pullName, s, say } from '../store'

const tabs = [
  { label: 'Arbeitsstände', value: 'B1' },
  { label: 'Planung', value: 'B5' },
  { label: 'Features', value: 'B3' }
]
const part = computed({ get: () => here.value.view, set: (view: ViewId) => (s.way[s.way.length - 1] = { view }) })
const search = ref('')
const synced = ref('vor 2 Min.')
const order: PullPhase[] = ['needs-you', 'autopilot', 'review', 'open', 'done']
const pulls = computed(() => s.pulls.filter((pull) => inProject(pull) && !pull.planned && (s.filter === 'done' ? pull.phase === 'done' : pull.phase !== 'done')))
const groups = computed(() => order.map((phase) => ({ phase, pulls: pulls.value.filter((pull) => pull.phase === phase) })).filter((group) => group.pulls.length))
const planned = computed(() => s.pulls.filter((pull) => inProject(pull) && pull.planned))
const done = (ids: string[]) => s.tickets.filter(({ id, state }) => ids.includes(id) && state === 'done').length
const hasFeatures = computed(() => s.project === 'shop')
const matches = (text: string) => text.toLowerCase().includes(search.value.trim().toLowerCase())
const epics = computed(() => (hasFeatures.value ? s.epics.map((epic) => ({ epic, features: s.features.filter((one) => one.epic === epic.id && (matches(one.title) || matches(epic.title))) })).filter(({ epic, features }) => features.length || matches(epic.title)) : []))
const loose = computed(() => (hasFeatures.value ? s.features.filter((one) => !one.epic && matches(one.title)) : []))
function sync() {
  if (s.is.offline) return say('Getrennt. Gezeigt wird der letzte Stand.')
  synced.value = 'wird geholt …'
  setTimeout(() => (synced.value = 'gerade eben'), 1100)
}
function addFeature() {
  const feature: Feature = { id: newId('feature'), title: 'Neues Feature', goal: '', tickets: [] }
  s.features.push(feature)
  go('B4', feature.id)
}
</script>

<template>
  <ScreenTop :title="projectName(s.project)" root>Backlog
    <template #end>
      <UButton v-if="part === 'B1' && s.is.canStart" icon="i-lucide-lightbulb" color="neutral" variant="ghost" @click="go('C4', 'idea')">Neue Idee</UButton>
      <UButton v-else-if="part === 'B5'" icon="i-lucide-plus" color="neutral" variant="ghost" @click="go('B7')">PR planen</UButton>
      <UButton v-else-if="hasFeatures" icon="i-lucide-plus" color="neutral" variant="ghost" @click="addFeature">Feature</UButton>
    </template>
  </ScreenTop>
  <div class="px-3 pt-2"><UTabs v-model="part" :items="tabs" :content="false" variant="link" /></div>
  <ScreenBody>
    <div v-if="part === 'B1'" class="px-2 pb-6">
      <div class="flex items-center justify-between gap-2 px-3 pt-2 text-sm text-muted">
        <span>{{ s.is.noGit ? 'nur auf dem Rechner' : `Stand ${synced}` }}</span>
        <span class="flex"><UButton size="sm" color="neutral" variant="ghost" @click="s.filter = s.filter === 'done' ? 'all' : 'done'">{{ s.filter === 'done' ? 'Offene' : 'Abgeschlossene' }}</UButton><UButton v-if="!s.is.noGit" size="sm" color="neutral" variant="ghost" icon="i-lucide-refresh-cw" square aria-label="Jetzt abgleichen" @click="sync" /></span>
      </div>
      <UEmpty v-if="!pulls.length" class="mt-6" icon="i-lucide-git-pull-request" :title="s.filter === 'done' ? 'Noch nichts abgeschlossen' : 'Keine Arbeitsstände'" description="Aus einem Chat, einer Idee oder der Planung entsteht der erste Pull Request." variant="naked" />
      <section v-for="group in groups" :key="group.phase">
        <GroupTitle>{{ { 'needs-you': 'Braucht dich', autopilot: 'Autopilot arbeitet', review: 'Zur Prüfung', open: 'Offen', done: 'Abgeschlossen' }[group.phase] }}</GroupTitle>
        <RowButton v-for="pull in group.pulls" :key="pull.id" :title="pull.title" @click="go('B2', pull.id)">
          <span class="font-semibold">{{ pullName(pull) }}</span>
          <span>{{ pull.tickets.length ? `${done(pull.tickets)} von ${pull.tickets.length} erledigt` : 'Keine Tickets' }}</span>
          <StateWord v-if="pull.checks !== 'none' && !s.is.noGit" :word="checkWords[pull.checks]" quiet />
          <span v-if="pull.blocker" class="basis-full">{{ pull.blocker }}</span>
          <span v-if="s.project === 'all'">{{ projectName(pull.project) }}</span>
        </RowButton>
      </section>
      <UCollapsible v-if="pulls.length && !s.is.noGit && s.filter !== 'done'" class="mt-4">
        <UButton block color="neutral" variant="ghost" trailing-icon="i-lucide-chevron-down" class="!justify-between text-muted">Branches ohne Pull Request (2)</UButton>
        <template #content><p class="px-4 py-2 text-sm">experiment/farben, 3 Commits, vor 5 Tagen</p><p class="px-4 py-2 text-sm">fix/umlaute, 1 Commit, vor 2 Wochen</p></template>
      </UCollapsible>
    </div>

    <UEmpty v-else-if="s.project === 'all'" class="mt-8" icon="i-lucide-layers" title="Wähle ein Projekt" description="Planung und Features gehören zu genau einem Projekt." variant="naked" :actions="[{ label: 'Zum Haus', onClick: () => (s.way = [{ view: 'H1' }]) }]" />

    <div v-else-if="part === 'B5'" class="px-2 pb-6">
      <UEmpty v-if="!planned.length" class="mt-6" icon="i-lucide-list-checks" title="Noch nichts geplant" description="Plane hier einen Pull Request, bevor es ihn gibt. Dafür brauchst du weder Git noch ein Konto." variant="naked" :actions="[{ label: 'PR planen', onClick: () => go('B7') }]" />
      <template v-else>
        <GroupTitle>Entwürfe</GroupTitle>
        <RowButton v-for="pull in planned" :key="pull.id" :title="pull.title || 'Ohne Titel'" icon="i-lucide-pencil" @click="go('B7', pull.id)">{{ pull.tickets.length ? `${pull.tickets.length} Tickets` : 'Keine Tickets' }}</RowButton>
      </template>
    </div>

    <div v-else class="px-2 pb-6">
      <div class="px-2 pt-3"><UInput v-model="search" icon="i-lucide-search" placeholder="Epics und Features suchen" aria-label="Epics und Features suchen" /></div>
      <UEmpty v-if="!epics.length && !loose.length" class="mt-6" icon="i-lucide-shapes" :title="search ? 'Nichts gefunden' : 'Noch keine Features'" :description="search ? undefined : 'Ein Feature beschreibt, was jemand danach kann. Leg das erste an.'" variant="naked" />
      <section v-for="{ epic, features } in epics" :key="epic.id">
        <GroupTitle>Epic</GroupTitle>
        <RowButton :title="epic.title" icon="i-lucide-shapes" @click="go('B4', epic.id)">{{ epic.goal }}</RowButton>
        <div class="ml-5 border-l-2 border-accented pl-1"><RowButton v-for="feature in features" :key="feature.id" :title="feature.title" @click="go('B4', feature.id)">{{ done(feature.tickets) }} von {{ feature.tickets.length }} erledigt</RowButton></div>
      </section>
      <section v-if="loose.length"><GroupTitle>Ohne Epic</GroupTitle><RowButton v-for="feature in loose" :key="feature.id" :title="feature.title" @click="go('B4', feature.id)">{{ feature.tickets.length ? `${done(feature.tickets)} von ${feature.tickets.length} erledigt` : 'Keine Tickets' }}</RowButton></section>
    </div>
  </ScreenBody>
</template>
