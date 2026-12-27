<script setup lang="ts">
/** Der Pfad (C6): alle Stationen vom ersten Chat bis zu diesem. Herkunft, nicht Git-Basis. */
import { computed } from 'vue'
import { contextFor, continueProject, firstChat, firstPull, openEvidence, revision } from '../first-project'
import { pullWord } from '../parts/words'
import ScreenBody from '../parts/ScreenBody.vue'
import RowButton from '../parts/RowButton.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import { go, here, inProject, isPull, pathTo, pullName, referencesFor, s } from '../store'

const stations = computed(() => pathTo(here.value.id ?? '').filter(inProject))
const items = computed(() =>
  stations.value.map((one, index) => ({
    one,
    value: index,
    icon: isPull(one) ? 'i-lucide-git-pull-request' : 'i-lucide-message-circle',
    title: one.title
  }))
)
const pull = computed(() => stations.value.findLast(isPull))
const focus = computed(() => {
  const last = stations.value.at(-1)
  return last && !isPull(last) && last.parent === last.pull && last.pull ? last.pull : (here.value.id ?? '')
})
const fromStart = computed(() => stations.value[0]?.id === firstChat)
const handover = computed(() => fromStart.value && firstPull.value && contextFor(firstPull.value))
const links = computed(() => referencesFor(stations.value))

function openStation(one: (typeof stations.value)[number]) {
  if (one.id === firstChat) return openEvidence(one.id, 'idea')
  if (one.id === revision.value?.chat) return openEvidence(one.id, 'goal')
  go(isPull(one) ? 'B2' : 'C3', one.id)
}
</script>

<template>
  <ScreenTop title="Pfad">
    {{ stations.length }} {{ stations.length === 1 ? 'Station' : 'Stationen' }}
    <template #end>
      <UButton
        class="path-map"
        color="neutral"
        variant="ghost"
        icon="i-lucide-workflow"
        @click="((s.mapFocus = focus), (s.mapView = undefined), go('C2'))"
        >Auf Karte zeigen</UButton
      >
    </template>
  </ScreenTop>
  <ScreenBody>
    <div class="grid gap-6 p-4">
      <section v-if="fromStart" class="grid gap-1">
        <h2 class="font-bold text-highlighted">{{ s.first?.name }} · Projektwissen</h2>
        <p v-if="handover && firstPull">
          {{ firstPull.outcome === 'merged' ? 'In main gemergt.' : 'Ohne Merge geschlossen. Umsetzung offen.' }}
        </p>
        <p v-if="revision" class="text-sm text-muted">
          Studio · Stand {{ revision.number }} ·
          {{ revision.result === 'accepted' ? 'bestätigt' : revision.result === 'revise' ? 'Änderung gewünscht' : 'offen' }}
        </p>
        <p v-if="revision?.observation" class="wrap-anywhere">{{ revision.observation }}</p>
        <details v-if="handover && firstPull?.decision">
          <summary class="cursor-pointer py-3 font-semibold text-primary">Deine Entscheidung zu {{ pullName(firstPull) }}</summary>
          <p>{{ firstPull.decision.question }}</p>
          <p class="font-semibold">{{ firstPull.decision.answer }}</p>
        </details>
        <UButton
          v-if="firstPull && !s.is.noGit && !s.is.noBacklog && !stations.includes(firstPull)"
          class="mt-1"
          variant="soft"
          icon="i-lucide-git-pull-request"
          @click="go('B2', firstPull.id)"
          >{{ pullName(firstPull) }} · {{ pullWord(firstPull).label }}</UButton
        >
        <UButton
          v-if="handover && firstPull"
          class="mt-1"
          block
          variant="soft"
          icon="i-lucide-message-circle-plus"
          @click="continueProject(firstPull)"
          >Mit diesem Stand weiter</UButton
        >
      </section>
      <p v-if="stations[0]?.parent" class="text-sm text-muted">Eine frühere Station ist nicht verfügbar.</p>
      <UTimeline :items="items" :model-value="stations.length - 1" :ui="{ title: 'hidden', wrapper: 'pb-4 min-w-0' }">
        <template #description="{ item }">
          <RowButton
            plain
            :title="item.one.title"
            :return-id="item.one.id"
            :current="item.one.id === here.id"
            class="rounded-lg border"
            :class="item.one.id === here.id ? 'border-primary bg-primary/10' : 'border-default bg-elevated'"
            @click="openStation(item.one)"
          >
            <template #before>
              <span class="text-muted"
                >{{ item.value + 1 }} · {{ isPull(item.one) ? 'Pull Request ' + pullName(item.one) : 'Chat'
                }}{{ item.one.id === here.id ? ' · hier bist du' : '' }}</span
              >
            </template>
            <span v-if="item.one.gist !== item.one.title" class="basis-full wrap-anywhere">{{ item.one.gist }}</span>
            <span v-if="!isPull(item.one) && item.one.archived" class="basis-full">Archiviert · nur lesen</span>
            <span v-else-if="fromStart" class="basis-full text-primary">{{
              item.one.id === firstChat
                ? 'Erste Idee'
                : item.one.id === revision?.chat
                  ? 'Prüfchat mit ' + revision?.agent
                  : isPull(item.one)
                    ? pullWord(item.one).label
                    : 'Folgegespräch'
            }}</span>
          </RowButton>
        </template>
      </UTimeline>
      <UAlert
        v-if="pull"
        color="neutral"
        variant="subtle"
        icon="i-lucide-git-branch"
        title="Baut heute auf"
        :description="`${pull.base}. Die Basis kann sich ändern, der Pfad bleibt.`"
      />
      <div v-if="links.length">
        <h2 class="mb-2 text-sm font-semibold text-muted">Querverweise</h2>
        <UButton
          v-for="chat in links"
          :key="chat.id"
          block
          color="neutral"
          variant="outline"
          class="!justify-start"
          icon="i-lucide-link"
          @click="go('C3', chat.id)"
          ><span class="wrap-anywhere text-left whitespace-normal">{{ chat.title }}</span></UButton
        >
      </div>
    </div>
  </ScreenBody>
</template>
