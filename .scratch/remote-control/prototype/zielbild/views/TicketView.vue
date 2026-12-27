<script setup lang="ts">
/** Ein Ticket (B6): Status, Kriterien, Blocker und der Weg zu Feature und Pull Request. */
import NativeField from '../parts/NativeField.vue'
import { activity } from '../data'
import { computed, watch } from 'vue'
import RowButton from '../parts/RowButton.vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import StateWord from '../parts/StateWord.vue'
import { ticketWords } from '../parts/words'
import { go, here, pullName, s } from '../store'

const ticket = computed(() => s.tickets.find(({ id }) => id === here.value.id))
const feature = computed(() => s.features.find((one) => one.tickets.includes(ticket.value?.id ?? '')))
const pull = computed(() => s.pulls.find((one) => !one.planned && one.tickets.includes(ticket.value?.id ?? '')))
const states = [
  { label: 'offen', value: 'open' },
  { label: 'in Arbeit', value: 'building' },
  { label: 'erledigt', value: 'done' }
]
watch(
  () => ticket.value?.state,
  (state) => {
    if (state && ticket.value && pull.value)
      pull.value.activity = activity(`Ticket „${ticket.value.title}“ jetzt ${ticketWords[state].label}`)
  }
)
</script>

<template>
  <template v-if="ticket">
    <ScreenTop :title="ticket.title"><StateWord :word="ticketWords[ticket.state]" quiet />Ticket</ScreenTop>
    <ScreenBody>
      <div class="grid gap-5 p-4">
        <NativeField label="Status" v-model="ticket.state" :items="states" />
        <section>
          <h2 class="font-semibold text-highlighted">Fertig, wenn</h2>
          <p v-if="!ticket.criteria.length" class="py-2 text-muted">Noch keine Kriterien.</p>
          <UCheckbox v-for="one in ticket.criteria" :key="one.text" v-model="one.met" :label="one.text" />
        </section>
        <section v-if="pull?.decision && !s.is.noGit" class="grid gap-1">
          <h2 class="font-semibold text-highlighted">Entscheidung zu {{ pullName(pull) }}</h2>
          <p>{{ pull.decision.question }}</p>
          <p class="font-semibold text-primary">Deine Antwort · {{ pull.decision.answer }}</p>
        </section>
        <NativeField label="Wartet auf" v-model="ticket.blocker" placeholder="nichts" />
        <section>
          <h2 class="font-semibold text-highlighted">Gehört zu</h2>
          <RowButton v-if="feature" class="-mx-3" icon="i-lucide-shapes" :title="feature.title" @click="go('B4', feature.id)"
            >Feature</RowButton
          >
          <RowButton v-if="pull" class="-mx-3" icon="i-lucide-git-pull-request" :title="pull.title" @click="go('B2', pull.id)"
            >Pull Request {{ pullName(pull) }}</RowButton
          >
          <p v-else class="py-2 text-muted">Noch kein Pull Request.</p>
        </section>
      </div>
    </ScreenBody>
  </template>
</template>
