<script setup lang="ts">
/** Ein Ticket (B6): Status, Kriterien, Blocker und der Weg zu Feature und Pull Request. */
import { edition, latest, matches, replay } from '../studio-model'
import { canTest, hasRevision, preview, tryApp, useReport, locate } from '../studio'
import StudioOrder from '../parts/StudioOrder.vue'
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
const basis = computed(() => ticket.value && pulls.value.find((p) => hasRevision(p, ticket.value!)))
const source = computed(() => basis.value?.studio && edition(basis.value.studio, ticket.value?.source?.version))
const work = computed(() => basis.value?.studio?.jobs.findLast((j) => j.kind === 'implementation' && j.ticket === ticket.value?.id))
const stage = computed(() => (ticket.value?.source ? ticket.value.state : 'ticket'))
const ready = computed(() => ticket.value && basis.value && canTest(basis.value, ticket.value))
const noted = computed(() =>
  ticket.value?.source?.notes.some(
    (note) =>
      !!source.value && matches(source.value, note) && note.page === (source.value.feedback?.page ?? source.value.seen ?? 'C1')
  )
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
    <ScreenBody :key="stage" :section="stage">
      <div class="grid gap-5 p-4">
        <section v-if="basis?.studio && source" class="grid min-w-0 gap-2">
          <h2 class="font-semibold text-highlighted">Grundlage · {{ pullName(basis) }}</h2>
          <p>Clickdummy · Fassung {{ source.number }} abgenommen</p>
          <p v-if="latest(basis.studio).number !== source.number" class="text-sm text-warning">
            Neuere Fassung vorhanden. Der Auftrag bleibt bei Fassung {{ source.number }}.
          </p>
          <UButton
            block
            variant="soft"
            @click="preview(basis, source.feedback?.page ?? source.seen ?? 'C1', source.number, replay(source), true)"
            >Abgenommene Fassung</UButton
          >
          <template v-if="ready">
            <UButton block icon="i-lucide-smartphone" @click="tryApp(basis, ticket)">App-Beispiel prüfen</UButton>
            <p class="text-sm text-muted">Du testest dieselbe Fassung im Clickdummy. Eine echte Änderung der App steht noch aus.</p>
          </template>
          <p v-else-if="work?.state === 'interrupted'" class="text-warning" role="status">
            Umsetzung unterbrochen. Der Auftrag kann erneut starten.
          </p>
        </section>
        <p v-else-if="ticket.source" class="text-warning">Die Grundlage ist nicht verfügbar. Prüfe den Zugriff auf den PR.</p>
        <NativeField v-if="!ticket.source" label="Status" v-model="ticket.state" :items="states" />
        <section>
          <h2 class="font-semibold text-highlighted">Fertig, wenn</h2>
          <p v-if="!ticket.criteria.length" class="py-2 text-muted">Noch keine Kriterien.</p>
          <UCheckbox
            v-for="one in ticket.criteria"
            :key="one.text"
            v-model="one.met"
            :label="one.text"
            :disabled="!!ticket.source && (!ready || !noted || !s.is.canApprove || s.is.offline || basis?.phase === 'done')"
          />
          <p v-if="ready && !noted" class="text-sm text-muted">
            Halte zuerst eine Beobachtung zu
            {{ source?.feedback?.justStep ? locate(source.feedback) : (source?.feedback?.page ?? source?.seen ?? 'C1') }} im
            App-Beispiel fest.
          </p>
          <p v-else-if="ready" class="text-sm text-muted">
            Ein Haken gilt nur für das Beispiel. Das echte Prüfergebnis bleibt offen.
          </p>
        </section>
        <section v-if="basis && ticket.source?.notes.length" data-evidence="observation" class="grid min-w-0 gap-3">
          <h2 class="font-semibold text-highlighted">Rückmeldungen zum Beispiel</h2>
          <article v-for="note in ticket.source.notes" :key="note.id" class="grid min-w-0 gap-1">
            <p class="text-sm text-muted">{{ locate(note) }} · {{ note.width }} px</p>
            <p class="wrap-anywhere"><strong>Beobachtung</strong> · {{ note.observed }}</p>
            <p v-if="note.proposal" class="wrap-anywhere"><strong>Vorschlag</strong> · {{ note.proposal }}</p>
            <UButton v-if="basis.phase !== 'done'" block variant="soft" @click="useReport(basis, ticket, note)"
              >Im Entwurf öffnen</UButton
            >
          </article>
        </section>
        <section v-if="basis && ticket.state === 'open'">
          <StudioOrder :pull="basis" :ticket="ticket" />
        </section>
        <template v-for="pull of pulls" :key="pull.id">
          <section v-if="pull.decision" class="grid gap-1">
            <h2 class="font-semibold text-highlighted">Entscheidung zu {{ pullName(pull) }}</h2>
            <p>{{ pull.decision.question }}</p>
            <p class="font-semibold text-primary">Antwort · {{ pull.decision.answer }}</p>
            <p v-if="pull.id === s.first?.request" class="text-sm text-muted">
              Die Antwort hält den Auftrag fest. Das Prüfergebnis steht gesondert im PR.
            </p>
          </section>
        </template>
        <NativeField
          label="Wartet auf"
          :disabled="!!ticket.source && (ticket.state !== 'open' || s.is.offline || !s.is.canStart)"
          v-model="ticket.blocker"
          placeholder="nichts"
        />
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
          <template v-if="basis && ticket.source">
            <RowButton v-if="work" class="-mx-3" title="Zur Umsetzung" icon="i-lucide-message-square" @click="go('C3', work.chat)"
              >Session am PR</RowButton
            >
            <RowButton class="-mx-3" title="Zur Planung" icon="i-lucide-message-square" @click="go('C3', ticket.source.chat)"
              >Session am PR</RowButton
            >
            <RowButton class="-mx-3" title="Zum Studio" icon="i-lucide-folder-open" @click="go('B8', basis.id)"
              >Aktueller Entwurf</RowButton
            >
          </template>
          <p v-if="!pulls.length" class="py-2 text-muted">
            {{ s.is.noGit ? 'Kein lokaler Arbeitsstand.' : 'Noch kein Pull Request.' }}
          </p>
        </section>
      </div>
    </ScreenBody>
  </template>
</template>
