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
import { go, here, inProject, pullName, s, visiblePull } from '../store'

const ticket = computed(() => s.tickets.find(({ id }) => id === here.value.id))
const feature = computed(() => s.features.find((one) => one.tickets.includes(ticket.value?.id ?? '')))
const pulls = computed(() =>
  s.pulls.filter((one) => inProject(one) && visiblePull(one) && one.tickets.includes(ticket.value?.id ?? ''))
)
const states = Object.entries(ticketWords).map(([value, word]) => ({ value, label: word.label }))
watch(
  () => ticket.value?.state,
  (state) => {
    if (!state || !ticket.value) return
    for (const pull of pulls.value) pull.activity = activity(`Ticket „${ticket.value.title}“ jetzt ${ticketWords[state].label}`)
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
        <template v-for="pull of pulls" :key="pull.id">
          <section v-if="pull.decision" class="grid gap-1">
            <h2 class="font-semibold text-highlighted">Entscheidung zu {{ pullName(pull) }}</h2>
            <p>{{ pull.decision.question }}</p>
            <p class="font-semibold text-primary">Deine Antwort · {{ pull.decision.answer }}</p>
            <p v-if="pull.id === s.first?.request" class="text-sm text-muted">
              Deine Antwort hält den Auftrag fest. Das Prüfergebnis steht gesondert im PR.
            </p>
          </section>
        </template>
        <NativeField label="Wartet auf" v-model="ticket.blocker" placeholder="nichts" />
        <section>
          <h2 class="font-semibold text-highlighted">Gehört zu</h2>
          <RowButton v-if="feature" class="-mx-3" icon="i-lucide-shapes" :title="feature.title" @click="go('B4', feature.id)"
            >Feature</RowButton
          >
          <RowButton
            v-for="pull in pulls"
            :key="pull.id"
            class="-mx-3"
            icon="i-lucide-git-pull-request"
            :title="pull.title"
            @click="go('B2', pull.id)"
            >Pull Request {{ pullName(pull) }}</RowButton
          >
          <p v-if="!pulls.length" class="py-2 text-muted">
            {{ s.is.noGit ? 'Kein lokaler Arbeitsstand.' : 'Noch kein Pull Request.' }}
          </p>
        </section>
      </div>
    </ScreenBody>
  </template>
</template>
