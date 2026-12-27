<script setup lang="ts">
/** Das Backlog mit seinen drei Bereichen: Arbeitsstände (B1), Planung (B5) und Feature-Backlog (B3). */
import { computed, onUnmounted, ref } from 'vue'
import type { Feature } from '../data'
import type { ViewId } from '../map'
import GroupTitle from '../parts/GroupTitle.vue'
import RowButton from '../parts/RowButton.vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import StateWord from '../parts/StateWord.vue'
import { checkWords, pullWord } from '../parts/words'
import { go, here, inProject, newId, phaseOrder, projectName, pullName, s, say, workItems } from '../store'

const tabs = [
  { label: 'Arbeitsstände', value: 'B1' },
  { label: 'Planung', value: 'B5' },
  { label: 'Features', value: 'B3' }
]
const part = computed({ get: () => here.value.view, set: (view: ViewId) => (s.way[s.way.length - 1] = { view }) })
const search = computed({
  get: () => s.search[s.project ?? ''] ?? '',
  set: (value: string) => {
    if (s.project) s.search[s.project] = value
  }
})
const synced = ref('vor 2 Min.')
const now = ref(Date.now())
const timer = setInterval(() => (now.value = Date.now()), 30_000)
onUnmounted(() => clearInterval(timer))

function when(at: number) {
  const minutes = Math.floor((now.value - at) / 60_000)
  if (minutes < 1) return 'gerade eben'
  return minutes === 1 ? 'vor einer Minute' : `vor ${minutes} Minuten`
}

const groups = computed(() =>
  phaseOrder
    .filter((phase) => (phase === 'done') === (s.filter === 'done'))
    .map((phase) => ({ phase, items: workItems.value.filter((item) => item.phase === phase) }))
    .filter((group) => group.items.length)
)
const planned = computed(() => s.pulls.filter((pull) => inProject(pull) && pull.planned))
const done = (ids: string[]) => s.tickets.filter(({ id, state }) => ids.includes(id) && state === 'done').length
const hasFeatures = computed(() => !!s.project)
const matches = (text: string) => text.toLowerCase().includes(search.value.trim().toLowerCase())
const epics = computed(() =>
  hasFeatures.value
    ? s.epics
        .map((epic) => ({
          epic,
          features: s.features.filter((one) => one.epic === epic.id && (matches(one.title) || matches(epic.title)))
        }))
        .filter(({ epic, features }) => features.length || matches(epic.title))
    : []
)
const loose = computed(() => (hasFeatures.value ? s.features.filter((one) => !one.epic && matches(one.title)) : []))
function sync() {
  if (s.is.offline) return say('Getrennt. Gezeigt wird der letzte Stand.')
  synced.value = 'wird geholt …'
  setTimeout(() => (synced.value = 'gerade eben'), 1100)
}
function addEpic() {
  const epic = { id: newId('epic'), title: '', goal: '' }
  s.epics.push(epic)
  go('B4', epic.id)
}
function addFeature() {
  const feature: Feature = { id: newId('feature'), title: '', goal: '', tickets: [] }
  s.features.push(feature)
  go('B4', feature.id)
}
</script>

<template>
  <ScreenTop :project="projectName(s.project)" title="Backlog" root>
    <template #end>
      <UButton
        v-if="part === 'B1' && s.is.canStart"
        icon="i-lucide-lightbulb"
        color="neutral"
        variant="ghost"
        @click="go('C4', 'idea')"
        >Neue Idee</UButton
      >
      <UButton v-else-if="part === 'B5' && planned.length" icon="i-lucide-plus" color="neutral" variant="ghost" @click="go('B7')"
        >PR planen</UButton
      >
      <UButton v-else-if="part === 'B3' && hasFeatures" icon="i-lucide-plus" color="neutral" variant="ghost" @click="addFeature"
        >Feature</UButton
      >
    </template>
  </ScreenTop>
  <div class="px-3 pt-2"><UTabs v-model="part" :items="tabs" :content="false" variant="link" /></div>
  <ScreenBody :key="part">
    <div v-if="part === 'B1'" class="px-2 pb-6">
      <div class="sync-tools flex flex-wrap items-center justify-between gap-2 px-3 pt-2 text-sm text-muted">
        <span>{{ s.is.noGit ? 'nur auf dem Rechner' : `Stand ${synced}` }}</span>
        <span class="flex min-w-0 flex-wrap"
          ><UButton size="sm" color="neutral" variant="ghost" @click="s.filter = s.filter === 'done' ? 'all' : 'done'">{{
            s.filter === 'done' ? 'Offene' : 'Abgeschlossene'
          }}</UButton
          ><UButton
            v-if="!s.is.noGit"
            size="sm"
            color="neutral"
            variant="ghost"
            icon="i-lucide-refresh-cw"
            square
            aria-label="Jetzt abgleichen"
            @click="sync"
        /></span>
      </div>
      <UEmpty
        v-if="!groups.length"
        class="mt-6"
        icon="i-lucide-git-pull-request"
        :title="s.filter === 'done' ? 'Noch nichts abgeschlossen' : 'Keine Arbeitsstände'"
        :description="
          s.filter === 'done'
            ? 'Unter „Offene“ siehst du die laufenden Arbeiten.'
            : 'Aus einem Chat, einer Idee oder der Planung entsteht der erste Pull Request.'
        "
        variant="naked"
      />
      <section v-for="group in groups" :key="group.phase">
        <GroupTitle>{{
          {
            'needs-you': 'Braucht dich',
            autopilot: 'Autopilot arbeitet',
            review: 'Zur Prüfung',
            open: 'Offen',
            done: 'Abgeschlossen'
          }[group.phase]
        }}</GroupTitle>
        <template v-for="{ id, members, latest } in group.items" :key="id">
          <UCard
            v-if="members.length > 1"
            class="my-1"
            :ui="{ header: 'px-3 py-2 sm:px-3 sm:py-2 bg-elevated', body: 'p-0 sm:p-0 divide-y divide-default' }"
          >
            <template #header>
              <h3 class="flex flex-wrap items-baseline justify-between gap-x-2 font-bold text-highlighted">
                {{ latest.workItem?.title }}
                <span class="text-sm font-normal text-muted">{{ members.length }} Pull Requests</span>
              </h3>
            </template>
            <RowButton
              v-for="pull in members"
              :key="pull.id"
              :title="`${pullName(pull)} · ${pull.title}`"
              :time="when(pull.activity.at)"
              @click="go('B2', pull.id)"
            >
              <StateWord :word="pullWord(pull)" quiet />
              <span class="basis-full text-default">{{ pull.activity.text }}</span>
              <span v-if="pull.blocker" class="basis-full">{{ pull.blocker }}</span>
            </RowButton>
          </UCard>
          <RowButton v-else :title="latest.title" :time="when(latest.activity.at)" @click="go('B2', latest.id)">
            <span class="font-semibold">{{ pullName(latest) }}</span>
            <StateWord v-if="latest.outcome" :word="pullWord(latest)" quiet />
            <span v-if="latest.tickets.length || !latest.studio">{{
              latest.tickets.length ? `${done(latest.tickets)} von ${latest.tickets.length} erledigt` : 'Keine Tickets'
            }}</span>
            <StateWord v-if="latest.checks !== 'none' && !s.is.noGit" :word="checkWords[latest.checks]" quiet />
            <span class="basis-full text-default">{{ latest.activity.text }}</span>
            <span v-if="latest.blocker" class="basis-full">{{ latest.blocker }}</span>
          </RowButton>
        </template>
      </section>
    </div>

    <div v-else-if="part === 'B5'" class="px-2 pb-6">
      <UEmpty
        v-if="!planned.length"
        class="mt-6"
        icon="i-lucide-list-checks"
        title="Noch nichts geplant"
        description="Plane hier einen Pull Request, bevor es ihn gibt. Dafür brauchst du weder Git noch ein Konto."
        variant="naked"
        :actions="[{ label: 'PR planen', onClick: () => go('B7') }]"
      />
      <template v-else>
        <GroupTitle>Entwürfe</GroupTitle>
        <RowButton
          v-for="pull in planned"
          :key="pull.id"
          :title="pull.title || 'Ohne Titel'"
          icon="i-lucide-pencil"
          @click="go('B7', pull.id)"
          >{{ pull.tickets.length ? `${pull.tickets.length} Tickets` : 'Keine Tickets' }}</RowButton
        >
      </template>
    </div>

    <div v-else class="px-2 pb-6">
      <div class="flex items-center gap-2 px-2 pt-3">
        <UInput v-model="search" icon="i-lucide-search" placeholder="Suchen" aria-label="Epics und Features suchen" /><UButton
          icon="i-lucide-plus"
          class="shrink-0"
          variant="soft"
          @click="addEpic"
          >Epic</UButton
        >
      </div>
      <UEmpty
        v-if="!epics.length && !loose.length"
        class="mt-6"
        icon="i-lucide-shapes"
        :title="search ? 'Nichts gefunden' : 'Noch keine Features'"
        :description="
          search
            ? 'Ändere den Suchbegriff oder leere das Feld.'
            : 'Ein Feature beschreibt, was jemand danach kann. Leg das erste an.'
        "
        variant="naked"
      />
      <section v-for="{ epic, features } in epics" :key="epic.id">
        <GroupTitle>Epic</GroupTitle>
        <RowButton :title="epic.title || 'Neues Epic'" icon="i-lucide-shapes" @click="go('B4', epic.id)">{{ epic.goal }}</RowButton>
        <div class="ml-5 border-l-2 border-accented pl-1">
          <RowButton
            v-for="feature in features"
            :key="feature.id"
            :title="feature.title || 'Neues Feature'"
            @click="go('B4', feature.id)"
            >{{ done(feature.tickets) }} von {{ feature.tickets.length }} erledigt</RowButton
          >
        </div>
      </section>
      <section v-if="loose.length">
        <GroupTitle>Ohne Epic</GroupTitle
        ><RowButton
          v-for="feature in loose"
          :key="feature.id"
          :title="feature.title || 'Neues Feature'"
          @click="go('B4', feature.id)"
          >{{
            feature.tickets.length ? `${done(feature.tickets)} von ${feature.tickets.length} erledigt` : 'Keine Tickets'
          }}</RowButton
        >
      </section>
    </div>
  </ScreenBody>
</template>
