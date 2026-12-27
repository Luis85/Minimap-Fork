<script setup lang="ts">
/** Einen Pull Request planen (B7), nur lokal. „In Arbeitsstände übernehmen“ behält denselben Eintrag. */
import NativeField from '../parts/NativeField.vue'
import { activity } from '../data'
import { computed, ref } from 'vue'
import type { Pull } from '../data'
import ScreenDock from '../../../../../src/renderer/src/phone/components/frame/ScreenDock.vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import { back, here, newId, openTab, pullOf, s, say } from '../store'

const dropping = ref(false)
const known = pullOf(here.value.id)
const origin = s.way.at(-2)
const source = origin?.view === 'C7' ? 'pull:' + origin.id : undefined
const draftKey = [s.project, known?.id ?? source ?? 'new'].join('/')
s.plans[draftKey] ??= {
  title: known?.title ?? (source && s.drafts[source + ':title']) ?? '',
  body: known?.body ?? (source && s.drafts[source + ':body']) ?? '',
  tickets: [...(known?.tickets ?? s.selectedTickets)],
  question: known?.blocker ?? ''
}
const plan = s.plans[draftKey]!
for (const id of s.selectedTickets) if (!plan.tickets.includes(id)) plan.tickets.push(id)
s.selectedTickets = []
const chosen = computed(() => plan.tickets.flatMap((id) => s.tickets.find((one) => one.id === id) ?? []))
const rest = computed(() =>
  s.tickets.filter(({ id }) => !plan.tickets.includes(id) && !s.pulls.some((pull) => pull !== known && pull.tickets.includes(id)))
)
const place = computed(() => s.project ?? 'shop')

function save(planned: boolean): void {
  delete s.plans[draftKey]
  let pull = known
  if (!pull) {
    pull = {
      id: newId('plan'),
      activity: activity('Planung begonnen'),
      project: place.value,
      title: '',
      gist: '',
      phase: 'open',
      branch: 'noch keiner',
      base: 'noch keine',
      tickets: [],
      checks: 'none',
      body: ''
    } satisfies Pull
    s.pulls.push(pull)
    pull = s.pulls.at(-1)!
  }
  Object.assign(pull, {
    activity: activity(planned ? 'Planung gespeichert' : 'In Arbeitsstände übernommen'),
    title: plan.title.trim(),
    gist: plan.body.split('\n')[0] || plan.title,
    body: plan.body,
    tickets: plan.tickets,
    blocker: plan.question.trim() || undefined,
    planned
  })
}
function keep() {
  save(true)
  say('In der Planung gespeichert')
  openTab('B5')
}
function take() {
  save(false)
  say('In Arbeitsstände übernommen')
  s.filter = 'all'
  openTab('B1')
}
function drop() {
  delete s.plans[draftKey]
  if (known) s.pulls = s.pulls.filter((pull) => pull !== known)
  back()
  s.future = []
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
      <NativeField
        label="Titel"
        help="Für einen Arbeitsstand brauchst du einen Titel."
        v-model="plan.title"
        placeholder="Was ist danach anders?"
      />
      <NativeField label="Umfang" v-model="plan.body" :rows="3" placeholder="Was gehört dazu, was nicht?" />
      <section>
        <h2 class="font-semibold text-highlighted">Tickets in dieser Reihenfolge</h2>
        <p v-if="!chosen.length" class="py-2 text-muted">Keine Tickets. Das geht auch.</p>
        <ol class="mt-2 grid gap-2">
          <li
            v-for="(ticket, index) in chosen"
            :key="ticket.id"
            class="flex items-center gap-1 rounded-lg border border-default bg-elevated pl-3"
          >
            <span class="min-w-0 flex-1 py-2">{{ index + 1 }}. {{ ticket.title }}</span>
            <UButton
              icon="i-lucide-chevron-up"
              color="neutral"
              variant="ghost"
              square
              :disabled="!index"
              :aria-label="`${ticket.title} nach oben`"
              @click="up(ticket.id)"
            />
            <UButton
              icon="i-lucide-x"
              color="neutral"
              variant="ghost"
              square
              :aria-label="`${ticket.title} herausnehmen`"
              @click="plan.tickets.splice(index, 1)"
            />
          </li>
        </ol>
        <UDropdownMenu
          v-if="rest.length"
          :items="rest.map((ticket) => ({ label: ticket.title, onSelect: () => plan.tickets.push(ticket.id) }))"
          portal="#phone"
          ><UButton class="mt-2" color="neutral" variant="soft" icon="i-lucide-plus">Ticket hinzufügen</UButton></UDropdownMenu
        >
      </section>
      <NativeField label="Offene Frage oder Blocker" v-model="plan.question" placeholder="freiwillig" />
      <UButton
        v-if="!dropping && (known || plan.title || plan.body || plan.question || chosen.length)"
        color="error"
        variant="ghost"
        @click="dropping = true"
        >Entwurf verwerfen</UButton
      >
      <div v-if="dropping" class="grid gap-2 rounded-xl bg-error/10 p-3">
        <p>Nur der Entwurf wird gelöscht. Die Tickets bleiben erhalten.</p>
        <UButton color="error" @click="drop">Entwurf verwerfen</UButton>
        <UButton color="neutral" variant="outline" @click="dropping = false">Behalten</UButton>
      </div>
    </div>
  </ScreenBody>
  <ScreenDock class="form-actions grid">
    <UButton block :disabled="!plan.title.trim()" @click="take">In Arbeitsstände übernehmen</UButton>
    <UButton block color="neutral" variant="outline" @click="keep">Als Entwurf sichern</UButton>
  </ScreenDock>
</template>
