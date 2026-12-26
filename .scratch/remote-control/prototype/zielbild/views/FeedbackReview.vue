<script setup lang="ts">
/** Das Issue prüfen (F2): Ziel, Konto und jedes Wort, bevor es öffentlich wird. */
import { ref } from 'vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import { back, s, say } from '../store'
const sending = ref(false)
if (!s.feedback.title) Object.assign(s.feedback, { title: 'Karte verliert die Auswahl', body: 'Wenn ich zur Karte wechsle, ist der gewählte Zettel nicht mehr zu sehen.' })
function publish() {
  if (s.is.offline) return say('Getrennt. Der Entwurf bleibt stehen.')
  sending.value = true
  setTimeout(() => {
    sending.value = false
    if (s.is.unclearSend && !s.feedback.unclear) return void (s.feedback.unclear = true)
    s.feedback.unclear = false
    s.feedback.issue = 412
    back()
  }, 900)
}
</script>

<template>
  <ScreenTop title="Issue prüfen">wird öffentlich</ScreenTop>
  <ScreenBody>
    <div class="grid gap-4 p-4">
      <UAlert v-if="s.is.noGitHubAccount" color="warning" variant="subtle" icon="i-lucide-user-x" title="Kein GitHub-Konto am Rechner" description="Melde dich dort an, oder kopiere den Text. Der Entwurf bleibt stehen." :actions="[{ label: 'Text kopieren', color: 'warning', variant: 'soft', onClick: () => say('Kopiert') }]" />
      <UAlert v-if="s.feedback.unclear" color="warning" variant="subtle" icon="i-lucide-circle-help" title="Unklar, ob es ankam" description="Minimap sucht zuerst nach dem Issue und legt kein zweites an." />
      <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-lg border border-default bg-elevated p-3"><dt class="text-muted">Ziel</dt><dd>MichaelKayos/Minimap</dd><dt class="text-muted">Lesbar für</dt><dd class="font-semibold text-warning">alle</dd><dt class="text-muted">Konto</dt><dd>{{ s.is.noGitHubAccount ? 'keines' : 'beispiel-konto' }}</dd></dl>
      <UFormField label="Titel" required><UInput v-model="s.feedback.title" /></UFormField>
      <UFormField label="Beschreibung" help="Aus deinem Projekt ist nichts enthalten."><UTextarea v-model="s.feedback.body" :rows="7" autoresize /></UFormField>
    </div>
  </ScreenBody>
  <div class="grid grid-cols-2 gap-2 border-t border-default p-3"><UButton color="neutral" variant="outline" @click="back">Zurück</UButton><UButton :loading="sending" :disabled="!s.feedback.title.trim() || s.is.noGitHubAccount" @click="publish">{{ s.feedback.unclear ? 'Status prüfen' : 'Veröffentlichen' }}</UButton></div>
</template>
