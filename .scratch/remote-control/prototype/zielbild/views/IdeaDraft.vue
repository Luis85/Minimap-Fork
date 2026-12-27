<script setup lang="ts">
/** Der Entwurf einer Idee (C5): Ergebnis, Entscheidungen, offene Fragen und Tickets, bevor daraus ein Draft-PR wird. */
import { computed } from 'vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import { back, chatOf, checkingPull, go, here, s } from '../store'

const chat = computed(() => chatOf(here.value.id))
const parts = computed(() => [
  { title: 'Ergebnis', lines: ['Kunden merken eine falsche Hausnummer, bevor sie bezahlen.'] },
  { title: 'Entschieden', lines: ['Die Prüfung nennt immer den Grund und den nächsten Schritt.'] },
  { title: 'Offen', lines: chat.value?.request ? [chat.value.request.text] : ['Nichts'] },
  { title: 'Tickets', lines: ['Postleitzahl und Straße vergleichen', 'Meldung an der Kasse zeigen'] }
])
</script>

<template>
  <ScreenTop title="Entwurf">{{ chat?.title }}</ScreenTop>
  <ScreenBody tabindex="0" role="region" aria-label="Entwurf der Idee">
    <div class="grid gap-5 p-4">
      <section v-for="part in parts" :key="part.title">
        <h2 class="mb-1 text-lg font-bold text-highlighted">{{ part.title }}</h2>
        <p v-if="part.lines.length === 1" class="leading-relaxed">{{ part.lines[0] }}</p>
        <ul v-else class="grid gap-2">
          <li v-for="line in part.lines" :key="line" class="rounded-lg border border-default bg-elevated px-3 py-2">{{ line }}</li>
        </ul>
      </section>
    </div>
  </ScreenBody>
  <div class="grid gap-2 border-t border-default p-3">
    <p v-if="!s.is.canStart && !chat?.pull" role="alert">Erlaube am Rechner „Sessions starten“.</p>
    <p v-else-if="chat?.request" class="text-sm text-muted">
      Eine Frage ist noch offen. Du kannst den PR anlegen. Der Autopilot wartet auf die Antwort.
    </p>
    <div class="grid grid-cols-2 gap-2">
      <UButton color="neutral" variant="outline" @click="back">Weiter klären</UButton>
      <UButton v-if="chat?.pull" @click="go('B2', chat.pull)">Zum Pull Request</UButton>
      <UButton v-else :disabled="!s.is.canStart" @click="go('C7', chat?.id)">{{
        checkingPull(chat?.id) ? 'PR-Status prüfen' : 'PR-Entwurf prüfen'
      }}</UButton>
    </div>
  </div>
</template>
