<script setup lang="ts">
/** Einen Pull Request planen (B7), nur lokal. „In Arbeitsstände übernehmen“ behält denselben Eintrag. */
import { activity } from '../data'
import { computed, reactive } from 'vue'
import type { Pull } from '../data'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import { back, here, newId, openTab, pullOf, s, say } from '../store'

const known = pullOf(here.value.id)
const plan = reactive({ title: known?.title ?? '', body: known?.body ?? '', tickets: [...(known?.tickets ?? s.selectedTickets)], question: known?.blocker ?? '' })
s.selectedTickets = []
const chosen = computed(() => plan.tickets.flatMap((id) => s.tickets.find((one) => one.id === id) ?? []))
const rest = computed(() => s.tickets.filter(({ id }) => s.project === 'shop' && !plan.tickets.includes(id) && !s.pulls.some((pull) => pull !== known && pull.tickets.includes(id))))
const place = computed(() => s.project ?? 'shop')

function save(planned: boolean): void {
  let pull = known
  if (!pull) {
    pull = { id: newId('plan'), activity: activity('Planung begonnen'), project: place.value, title: '', gist: '', phase: 'open', branch: 'noch keiner', base: 'noch keine', tickets: [], checks: 'none', body: '' } satisfies Pull
    s.pulls.push(pull)
    pull = s.pulls.at(-1)!
  }
  Object.assign(pull, { activity: activity(planned ? 'Planung gespeichert' : 'In Arbeitsstände übernommen'), title: plan.title.trim(), gist: plan.body.split('\n')[0] || plan.title, body: plan.body, tickets: plan.tickets, blocker: plan.question.trim() || undefined, planned })
}
function keep() {
  save(true)
  say('In der Planung gespeichert')
  openTab('B5')
}
function take() {
  save(false)
  say('In Arbeitsstände übernommen')
  openTab('B1')
}
function drop() {
  s.pulls = s.pulls.filter((pull) => pull !== known)
  back()
}
function up(id: string) {
  const at = plan.tickets.indexOf(id)
  if (at > 0) plan.tickets.splice(at - 1, 0, ...plan.tickets.splice(at, 1))
}
</script>

<template>
  <ScreenTop title="PR planen">nur auf deinem Rechner</ScreenTop>
  <ScreenBody>
    <div class="grid gap-5 p-4">
      <UFormField label="Titel" required><UInput v-model="plan.title" placeholder="Was ist danach anders?" /></UFormField>
      <UFormField label="Umfang"><UTextarea v-model="plan.body" :rows="3" autoresize placeholder="Was gehört dazu, was nicht?" /></UFormField>
      <section>
        <h2 class="font-semibold text-highlighted">Tickets in dieser Reihenfolge</h2>
        <p v-if="!chosen.length" class="py-2 text-muted">Keine Tickets. Das geht auch.</p>
        <ol class="mt-2 grid gap-2">
          <li v-for="(ticket, index) in chosen" :key="ticket.id" class="flex items-center gap-1 rounded-lg border border-default bg-elevated pl-3">
            <span class="min-w-0 flex-1 py-2">{{ index + 1 }}. {{ ticket.title }}</span>
            <UButton icon="i-lucide-chevron-up" color="neutral" variant="ghost" square :disabled="!index" :aria-label="`${ticket.title} nach oben`" @click="up(ticket.id)" />
            <UButton icon="i-lucide-x" color="neutral" variant="ghost" square :aria-label="`${ticket.title} herausnehmen`" @click="plan.tickets.splice(index, 1)" />
          </li>
        </ol>
        <UDropdownMenu v-if="rest.length" :items="rest.map((ticket) => ({ label: ticket.title, onSelect: () => plan.tickets.push(ticket.id) }))" portal="#phone"><UButton class="mt-2" color="neutral" variant="soft" icon="i-lucide-plus">Ticket hinzufügen</UButton></UDropdownMenu>
      </section>
      <UFormField label="Offene Frage oder Blocker"><UInput v-model="plan.question" placeholder="freiwillig" /></UFormField>
      <UButton v-if="known" color="error" variant="ghost" @click="drop">Entwurf verwerfen, Tickets behalten</UButton>
    </div>
  </ScreenBody>
  <div class="grid gap-2 border-t border-default p-3">
    <UButton block :disabled="!plan.title.trim()" @click="take">In Arbeitsstände übernehmen</UButton>
    <UButton block color="neutral" variant="outline" @click="keep">Als Entwurf sichern</UButton>
  </div>
</template>
