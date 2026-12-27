<script setup lang="ts">
/** Der Pfad (C6): alle Stationen vom ersten Chat bis zu diesem. Herkunft, nicht Git-Basis. */
import { computed } from 'vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import { go, here, isPull, pathTo, pullName, s } from '../store'

const stations = computed(() =>
  pathTo(here.value.id ?? '').filter((one) => !isPull(one) || (!s.is.noBacklog && !(s.is.noGit && one.number)))
)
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
const links = computed(() =>
  s.chats.filter((chat) => chat.project === s.project && chat.id === 'adresse' && chat.id !== here.value.id)
)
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
      <UTimeline :items="items" :model-value="stations.length - 1" :ui="{ title: 'hidden', wrapper: 'pb-4 min-w-0' }">
        <template #description="{ item }">
          <button
            type="button"
            class="min-h-11 w-full rounded-lg border px-3 py-2 text-left"
            :class="item.one.id === here.id ? 'border-primary bg-primary/10' : 'border-default bg-elevated'"
            @click="isPull(item.one) ? go('B2', item.one.id) : go('C3', item.one.id)"
          >
            <span class="block text-sm text-muted"
              >{{ item.value + 1 }} · {{ isPull(item.one) ? `Pull Request ${pullName(item.one)}` : 'Chat'
              }}{{ item.one.id === here.id ? ' · hier bist du' : '' }}</span
            >
            <span class="block font-semibold text-highlighted">{{ item.one.title }}</span>
            <span class="block text-sm">{{ item.one.gist }}</span>
          </button>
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
