<script setup lang="ts">
/** Der Entwurf einer Idee (C5): Ergebnis, Entscheidungen, offene Fragen und Tickets, bevor daraus ein Draft-PR wird. */
import { computed } from 'vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import { back, chatOf, go, here, s } from '../store'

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
  <ScreenBody>
    <div class="grid gap-5 p-4">
      <section v-for="part in parts" :key="part.title">
        <h2 class="mb-1 text-lg font-bold text-highlighted">{{ part.title }}</h2>
        <p v-if="part.lines.length === 1" class="leading-relaxed">{{ part.lines[0] }}</p>
        <ul v-else class="grid gap-2"><li v-for="line in part.lines" :key="line" class="rounded-lg border border-default bg-elevated px-3 py-2">{{ line }}</li></ul>
      </section>
    </div>
  </ScreenBody>
  <div class="grid gap-2 border-t border-default p-3">
    <p v-if="chat?.request" class="text-sm text-muted">Eine Frage ist noch offen. Anlegen geht trotzdem; der Autopilot wartet, bis sie beantwortet ist.</p>
    <div class="grid grid-cols-2 gap-2">
      <UButton color="neutral" variant="outline" @click="back">Weiter klären</UButton>
      <UButton :disabled="!s.is.canStart" @click="go('C7', chat?.id)">Draft-PR anlegen</UButton>
    </div>
  </div>
</template>
