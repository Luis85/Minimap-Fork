<script setup lang="ts">
/** Der Ereigniskatalog (E5): suchen und wählen; Gesperrtes nennt den Grund. */
import { computed, ref } from 'vue'
import { events } from '../data'
import RowButton from '../parts/RowButton.vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import { back, s, swap } from '../store'
const search = ref('')
const shown = computed(() =>
  events.filter(({ title, id }) => `${title} ${id}`.toLowerCase().includes(search.value.trim().toLowerCase()))
)
function choose(id: string) {
  if (s.way.at(-2)?.view === 'E6') {
    s.watcherDraft.event = id
    return back()
  }
  s.watcherDraft = { id: undefined, event: id, agent: '', prompt: '' }
  swap('E6')
}
</script>

<template>
  <ScreenTop title="Ereignis wählen">Wann soll ein Chat beginnen?</ScreenTop>
  <div class="px-4 pt-3">
    <UInput v-model="search" icon="i-lucide-search" placeholder="Ereignis suchen" aria-label="Ereignis suchen" />
  </div>
  <ScreenBody>
    <div class="p-2">
      <UEmpty
        v-if="!shown.length"
        icon="i-lucide-search"
        title="Kein Ereignis gefunden"
        :actions="[{ label: 'Suche leeren', onClick: () => (search = '') }]"
        variant="naked"
      />
      <template v-for="event in shown" :key="event.id">
        <div v-if="event.locked" class="px-3 py-3 text-muted">
          <p class="flex items-center gap-2 font-semibold"><UIcon name="i-lucide-lock" class="size-4" />{{ event.title }}</p>
          <p class="text-sm">Nicht wählbar: {{ event.locked }}</p>
        </div>
        <RowButton v-else :title="event.title" @click="choose(event.id)">{{ event.detail }}</RowButton>
      </template>
    </div>
  </ScreenBody>
</template>
