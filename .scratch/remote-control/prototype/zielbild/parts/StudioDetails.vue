<script setup lang="ts">
/** Dieselben vier PR-Reiter. Die Angaben aus dem Studio bleiben von GitHub-Daten getrennt. */
import { computed } from 'vue'
import type { Pull, Ticket } from '../data'
import { go } from '../store'
import { replay, latest } from '../studio-model'
import { changes, locate, preview } from '../studio'
import RowButton from './RowButton.vue'
import { ticketWords } from './words'

const props = defineProps<{ pull: Pull; tickets: Ticket[]; part: string }>()
const book = props.pull.studio!
const head = computed(() => latest(book))
const versions = computed(() => [...book.editions].reverse())
const requests = computed(() => versions.value.filter((one) => one.feedback || one.decision))
const work = computed(() => props.tickets.filter((t) => t.source?.pull === props.pull.id))
</script>

<template>
  <section v-if="part === 'changes'" class="grid min-w-0 gap-4 p-4">
    <h2 class="font-semibold text-highlighted">Änderungen am Clickdummy</h2>
    <p v-if="!head.feedback" class="text-muted">Fassung {{ head.number }} ist die Vorlage für die erste Änderung.</p>
    <template v-for="edition in versions" :key="edition.number">
      <article v-if="edition.feedback" class="grid min-w-0 gap-2">
        <h3 class="font-semibold">{{ locate(edition.feedback) }} · Fassung {{ edition.number }}</h3>
        <p v-if="edition.feedback.flow" class="text-sm text-muted">
          {{ edition.feedback.justStep ? 'Nur dieser Schritt' : 'Ganze Seite' }}
        </p>
        <dl v-for="[key, from, to] in changes(book, edition)" :key="key" class="grid gap-1 wrap-anywhere">
          <dt class="font-medium">{{ key }}</dt>
          <dd class="text-sm text-muted">Vorher · {{ from }}</dd>
          <dd>Jetzt · {{ to }}</dd>
        </dl>
        <UButton block variant="soft" @click="preview(pull, edition.feedback.page, edition.number, replay(edition), true)"
          >Fassung {{ edition.number }} ansehen</UButton
        >
      </article>
    </template>
    <p class="text-sm text-muted">Nur im Beispiel. Der Dateivergleich auf GitHub bleibt unverändert.</p>
  </section>
  <section v-else-if="part === 'checks'" class="grid min-w-0 gap-2 p-4">
    <h2 class="font-semibold text-highlighted">Abnahme im Studio</h2>
    <p>{{ book.accepted ? 'Abgenommen · Fassung ' + book.accepted : 'Noch keine Fassung abgenommen.' }}</p>
    <p v-if="head.number !== book.accepted" class="text-sm text-muted">
      Fassung {{ head.number }} · {{ head.decision === 'revise' ? 'Änderung gewünscht' : 'Prüfung offen' }}
    </p>
    <UButton block variant="soft" @click="go('B8', pull.id)">Zum Studio</UButton>
    <h2 class="mt-2 font-semibold text-highlighted">Prüfung in der App</h2>
    <p v-if="!work.length" class="text-muted">Noch kein Umsetzungsticket.</p>
    <RowButton v-for="ticket in work" :key="ticket.id" class="-mx-3" :title="ticket.title" @click="go('B6', ticket.id)">
      Fassung {{ ticket.source?.version }} · {{ ticketWords[ticket.state].label }}
      <span class="basis-full">Rückmeldungen im Beispiel · {{ ticket.source?.notes.length }}</span>
    </RowButton>
    <p v-if="work.length" class="text-sm text-muted">Der Test in der echten App steht aus.</p>
    <template v-if="pull.number && pull.checks === 'none'">
      <h2 class="mt-2 font-semibold text-highlighted">GitHub</h2>
      <p class="text-muted">Noch keine Prüfergebnisse der CI.</p>
    </template>
  </section>
  <section v-else-if="part === 'talk'" class="grid min-w-0 gap-3 p-4">
    <h2 class="font-semibold text-highlighted">Abstimmung zum Entwurf</h2>
    <p v-if="!requests.length" class="text-muted">Noch keine Änderung oder Abnahme.</p>
    <article v-for="item in requests" :key="item.number" class="grid gap-1 wrap-anywhere">
      <h3 class="font-semibold">
        Fassung {{ item.number }} ·
        {{ item.decision === 'accepted' ? 'Abgenommen' : item.decision === 'revise' ? 'Änderung gewünscht' : 'Zur Prüfung' }}
      </h3>
      <p v-if="item.feedback">{{ locate(item.feedback) }} · {{ item.feedback.proposal }}</p>
      <p v-if="item.comment" class="text-sm text-muted">Prüfnotiz · {{ item.comment }}</p>
    </article>
    <p class="text-sm text-muted">Die Abstimmung bleibt im Beispiel. Auf GitHub wird kein Kommentar veröffentlicht.</p>
  </section>
</template>
