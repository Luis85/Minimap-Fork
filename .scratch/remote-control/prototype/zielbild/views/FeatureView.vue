<script setup lang="ts">
/** Ein Epic oder Feature (B4): Ziel, was darin steckt und die Pull Requests dazu. Tickets lassen sich für einen PR wählen. */
import NativeField from '../parts/NativeField.vue'
import { computed, onBeforeUnmount, ref } from 'vue'
import RowButton from '../parts/RowButton.vue'
import ScreenDock from '../../../../../src/renderer/src/phone/components/frame/ScreenDock.vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import StateWord from '../parts/StateWord.vue'
import { pullWord, ticketWords } from '../parts/words'
import { go, here, newId, pullName, s } from '../store'

const epic = computed(() => s.epics.find(({ id }) => id === here.value.id))
const feature = computed(() => s.features.find(({ id }) => id === here.value.id))
const inside = computed(() => s.features.filter((one) => one.epic === epic.value?.id))
const tickets = computed(() => s.tickets.filter(({ id }) => feature.value?.tickets.includes(id)))
const pulls = computed(() =>
  s.pulls.filter(
    (pull) =>
      pull.project === s.project && !(s.is.noGit && pull.number) && pull.tickets.some((id) => feature.value?.tickets.includes(id))
  )
)
/** Erst ein Inhalt macht aus dem neuen, noch namenlosen Eintrag einen Entwurf. */
const initial = epic.value ?? feature.value
const projectFeatures = s.features
const projectEpics = s.epics
const unstarted = initial && !initial.title && !initial.goal
onBeforeUnmount(() => {
  if (!initial || !unstarted || initial.title.trim() || initial.goal.trim()) return
  const list = 'tickets' in initial ? projectFeatures : projectEpics
  if (projectFeatures.some((item) => item.epic === initial.id || (item.id === initial.id && item.tickets.length))) return
  const index = list.findIndex((entry) => entry.id === initial.id)
  if (index >= 0) list.splice(index, 1)
  s.future = s.future.filter((entry) => entry.id !== initial.id)
})
const text = ref('')
function addFeature() {
  if (!epic.value?.title.trim()) return
  const id = newId('feature')
  s.features.push({ id, title: '', goal: '', tickets: [], epic: epic.value.id })
  go('B4', id)
}
const picked = ref<string[]>([])
function add() {
  const title = text.value.trim()
  if (!title || !feature.value) return
  const id = newId('ticket')
  s.tickets.push({ id, title, state: 'open', criteria: [] })
  feature.value.tickets.push(id)
  text.value = ''
}
function plan() {
  s.selectedTickets = picked.value
  go('B7')
}
const toggle = (id: string) =>
  (picked.value = picked.value.includes(id) ? picked.value.filter((one) => one !== id) : [...picked.value, id])
</script>

<template>
  <ScreenTop :title="epic ? epic.title || 'Neues Epic' : feature?.title || 'Neues Feature'">{{
    epic ? 'Epic' : `Feature${feature?.epic ? ` in „${s.epics.find(({ id }) => id === feature?.epic)?.title}“` : ''}`
  }}</ScreenTop>
  <ScreenBody>
    <div class="grid gap-5 p-4">
      <template v-if="epic">
        <NativeField label="Name" required v-model="epic.title" placeholder="Kaufabschluss" />
        <NativeField label="Ziel" v-model="epic.goal" :rows="2" />
        <UButton :disabled="!epic.title.trim()" icon="i-lucide-plus" @click="addFeature">Feature anlegen</UButton>
        <section>
          <h2 class="font-semibold text-highlighted">Features</h2>
          <RowButton
            v-for="one in inside"
            :key="one.id"
            class="-mx-3"
            :title="one.title || 'Neues Feature'"
            @click="go('B4', one.id)"
            >{{ one.goal }}</RowButton
          >
        </section>
      </template>
      <template v-else-if="feature">
        <NativeField label="Name" required v-model="feature.title" placeholder="Lieferadresse" />
        <NativeField label="Was kann jemand danach?" v-model="feature.goal" :rows="2" />
        <section>
          <h2 class="font-semibold text-highlighted">Tickets</h2>
          <p v-if="!tickets.length" class="py-2 text-muted">Noch keine. Das erste beschreibt den kleinsten nützlichen Schritt.</p>
          <div v-for="ticket in tickets" :key="ticket.id" class="-mx-3 flex items-center">
            <UCheckbox
              :model-value="picked.includes(ticket.id)"
              :aria-label="`${ticket.title} für einen PR wählen`"
              class="min-w-11 justify-center"
              @update:model-value="toggle(ticket.id)"
            />
            <RowButton class="min-w-0 flex-1" :title="ticket.title" @click="go('B6', ticket.id)"
              ><StateWord :word="ticketWords[ticket.state]" quiet
            /></RowButton>
          </div>
          <form class="mt-3" @submit.prevent="add">
            <UFormField label="Neues Ticket">
              <div class="flex items-center gap-2">
                <UInput v-model="text" class="min-w-0 flex-1" aria-label="Neues Ticket" />
                <UButton
                  type="submit"
                  class="shrink-0"
                  color="neutral"
                  variant="soft"
                  :disabled="!text.trim() || !feature.title.trim()"
                  >Anlegen</UButton
                >
              </div>
            </UFormField>
          </form>
        </section>
        <section v-if="pulls.length">
          <h2 class="font-semibold text-highlighted">Pull Requests</h2>
          <RowButton
            v-for="pull in pulls"
            :key="pull.id"
            class="-mx-3"
            :title="pull.title || 'Ohne Titel'"
            @click="go(pull.planned ? 'B7' : 'B2', pull.id)"
            ><span>{{ pull.planned ? 'in Planung' : pullName(pull) }}</span
            ><StateWord v-if="!pull.planned" :word="pullWord(pull)" quiet
          /></RowButton>
        </section>
      </template>
    </div>
  </ScreenBody>
  <ScreenDock v-if="picked.length" class="form-actions grid"
    ><UButton block @click="plan"
      >PR planen mit {{ picked.length }} {{ picked.length === 1 ? 'Ticket' : 'Tickets' }}</UButton
    ></ScreenDock
  >
</template>
