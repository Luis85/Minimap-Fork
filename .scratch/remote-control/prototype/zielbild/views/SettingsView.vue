<script setup lang="ts">
/** Einstellungen (E1) in zwei Teilen: was zum Projekt gehört und was zu diesem Gerät. Einen Projektschalter gibt es nicht (208). */
import { ref } from 'vue'
import GroupTitle from '../parts/GroupTitle.vue'
import RowButton from '../parts/RowButton.vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import { go, projectName, s, say } from '../store'
const model = ref('Opus')
const access = ref('Erst fragen')
const leaving = ref(false)
function leave() {
  s.paired = false
  s.project = undefined
  s.way = [{ view: 'Z1' }]
}
</script>

<template>
  <ScreenTop title="Einstellungen" root />
  <ScreenBody>
    <div class="px-2 pb-8">
      <GroupTitle>{{ s.project === 'all' ? 'Alle Projekte' : `Projekt ${projectName(s.project)}` }}</GroupTitle>
      <RowButton v-if="!s.is.serverMode" title="Agenten" icon="i-lucide-bot" @click="go('E2')">{{ s.agents.length }} Agenten, {{ s.agents.filter((one) => !one.approved).length }} nicht freigegeben</RowButton>
      <RowButton title="Watcher" icon="i-lucide-eye" @click="go('E4')">{{ s.watchers.length }} eingerichtet</RowButton>
      <GroupTitle>Neue Chats auf diesem Gerät</GroupTitle>
      <div class="grid grid-cols-2 gap-3 px-3 py-2"><UFormField label="Modell"><USelect v-model="model" portal="#phone" :items="['Opus', 'Sonnet', 'GPT']" /></UFormField><UFormField label="Berechtigung"><USelect v-model="access" portal="#phone" :items="['Nur lesen', 'Erst fragen']" /></UFormField></div>
      <GroupTitle>Dieses Gerät</GroupTitle>
      <div class="px-3"><USwitch v-model="s.notify" label="Benachrichtigen, solange die Seite offen ist" /></div>
      <dl class="mx-3 mt-2 grid grid-cols-[1fr_auto] gap-x-4 gap-y-3 rounded-lg border border-default bg-elevated p-3">
        <dt>Rechner</dt><dd class="text-muted">Büro, {{ s.is.offline ? 'getrennt' : 'verbunden' }}</dd>
        <dt>Kennung</dt><dd class="font-mono">{{ s.deviceName }}</dd>
        <dt>Sessions starten</dt><dd :class="s.is.canStart ? 'text-success' : 'text-muted'">{{ s.is.canStart ? 'erlaubt' : 'aus' }}</dd>
        <dt>Freigaben und Terminal</dt><dd :class="s.is.canApprove ? 'text-success' : 'text-muted'">{{ s.is.canApprove ? 'erlaubt' : 'aus' }}</dd>
        <dt>Fassung</dt><dd class="text-muted">2.4.0</dd>
      </dl>
      <p class="px-3 pt-2 text-sm text-muted">Rechte vergibst du am Rechner im Dialog „Remote Control“.</p>
      <div class="mt-3 grid gap-2 px-3">
        <UButton block color="neutral" variant="outline" icon="i-lucide-megaphone" @click="go('F1')">Feedback zu Minimap</UButton>
        <UButton block color="neutral" variant="outline" icon="i-lucide-smartphone" @click="say('Im Browsermenü „Zum Home-Bildschirm“ wählen')">Installieren</UButton>
        <UButton v-if="!leaving" block color="neutral" variant="ghost" @click="leaving = true">Abmelden</UButton>
        <div v-else class="grid gap-2 rounded-lg bg-error/10 p-3"><p>Danach brauchst du am Rechner einen neuen Code.</p><div class="grid grid-cols-2 gap-2"><UButton color="error" @click="leave">Abmelden</UButton><UButton color="neutral" variant="outline" @click="leaving = false">Bleiben</UButton></div></div>
      </div>
    </div>
  </ScreenBody>
</template>
