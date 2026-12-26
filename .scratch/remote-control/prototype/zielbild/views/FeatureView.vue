<script setup lang="ts">
/** Ein Epic oder Feature (B4): Ziel, was darin steckt und die Pull Requests dazu. Tickets lassen sich für einen PR wählen. */
import { computed, ref } from 'vue'
import RowButton from '../parts/RowButton.vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import StateWord from '../parts/StateWord.vue'
import { phaseWords, ticketWords } from '../parts/words'
import { go, here, newId, pullName, s } from '../store'

const epic = computed(() => s.epics.find(({ id }) => id === here.value.id))
const feature = computed(() => s.features.find(({ id }) => id === here.value.id))
const inside = computed(() => s.features.filter((one) => one.epic === epic.value?.id))
const tickets = computed(() => s.tickets.filter(({ id }) => feature.value?.tickets.includes(id)))
const pulls = computed(() => s.pulls.filter((pull) => pull.tickets.some((id) => feature.value?.tickets.includes(id))))
const text = ref('')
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
const toggle = (id: string) => (picked.value = picked.value.includes(id) ? picked.value.filter((one) => one !== id) : [...picked.value, id])
</script>

<template>
  <ScreenTop :title="epic?.title ?? feature?.title ?? 'Feature'">{{ epic ? 'Epic' : `Feature${feature?.epic ? ` in „${s.epics.find(({ id }) => id === feature?.epic)?.title}“` : ''}` }}</ScreenTop>
  <ScreenBody>
    <div class="grid gap-5 p-4">
      <template v-if="epic">
        <p class="leading-relaxed">{{ epic.goal }}</p>
        <section><h2 class="font-semibold text-highlighted">Features</h2><RowButton v-for="one in inside" :key="one.id" class="-mx-3" :title="one.title" @click="go('B4', one.id)">{{ one.goal }}</RowButton></section>
      </template>
      <template v-else-if="feature">
        <UFormField label="Name"><UInput v-model="feature.title" /></UFormField>
        <UFormField label="Was kann jemand danach?"><UTextarea v-model="feature.goal" :rows="2" autoresize /></UFormField>
        <section>
          <h2 class="font-semibold text-highlighted">Tickets</h2>
          <p v-if="!tickets.length" class="py-2 text-muted">Noch keine. Das erste beschreibt den kleinsten nützlichen Schritt.</p>
          <div v-for="ticket in tickets" :key="ticket.id" class="-mx-3 flex items-center">
            <UCheckbox :model-value="picked.includes(ticket.id)" :aria-label="`${ticket.title} für einen PR wählen`" class="min-w-11 justify-center" @update:model-value="toggle(ticket.id)" />
            <RowButton class="min-w-0 flex-1" :title="ticket.title" @click="go('B6', ticket.id)"><StateWord :word="ticketWords[ticket.state]" quiet /></RowButton>
          </div>
          <form class="mt-2 flex gap-2" @submit.prevent="add"><UInput v-model="text" placeholder="Neues Ticket" aria-label="Neues Ticket" /><UButton type="submit" color="neutral" variant="soft" :disabled="!text.trim()">Anlegen</UButton></form>
        </section>
        <section v-if="pulls.length"><h2 class="font-semibold text-highlighted">Pull Requests</h2><RowButton v-for="pull in pulls" :key="pull.id" class="-mx-3" :title="pull.title || 'Ohne Titel'" @click="go(pull.planned ? 'B7' : 'B2', pull.id)"><span>{{ pull.planned ? 'in Planung' : pullName(pull) }}</span><StateWord v-if="!pull.planned" :word="phaseWords[pull.phase]" quiet /></RowButton></section>
      </template>
    </div>
  </ScreenBody>
  <div v-if="picked.length" class="border-t border-default p-3"><UButton block @click="plan">PR planen mit {{ picked.length }} {{ picked.length === 1 ? 'Ticket' : 'Tickets' }}</UButton></div>
</template>
