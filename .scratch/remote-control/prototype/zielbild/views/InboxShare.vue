<script setup lang="ts">
/** Über Git teilen (I3): einschalten, was dabei wohin geht, und der letzte Abgleich. */
import { computed, ref } from 'vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import { back, s, say } from '../store'
const project = computed(() => s.project ?? 'shop')
const synced = ref('gerade eben')
function turnOn() {
  if (s.is.noGit || s.is.offline || !s.is.canStart) return
  s.sharing[project.value] = true
  say('Teilen ist möglich. Jede Nachricht beginnt lokal.')
  back()
}
</script>

<template>
  <ScreenTop title="Über Git teilen">{{ !s.is.noGit && s.sharing[project] ? 'eingeschaltet' : 'ausgeschaltet' }}</ScreenTop>
  <ScreenBody>
    <div class="grid gap-4 p-4">
      <UEmpty v-if="s.is.noGit" icon="i-lucide-git-branch" title="Dieser Ordner hat kein Git" description="Die Inbox funktioniert weiter, nur auf diesem Rechner." variant="naked" />
      <template v-else>
        <p class="leading-relaxed">Einzelne Nachrichten kommen in jede Arbeitskopie des Projekts. Alles andere bleibt auf deinem Rechner.</p>
        <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-lg border border-default bg-elevated p-3">
          <dt class="text-muted">Repository</dt><dd>beispiel/{{ project }}</dd>
          <dt class="text-muted">Remote</dt><dd>origin</dd>
          <dt class="text-muted">Branch</dt><dd>messages</dd>
          <dt class="text-muted">Lesbar für</dt><dd class="font-semibold text-warning">alle, das Repository ist öffentlich</dd>
          <template v-if="s.sharing[project]"><dt class="text-muted">Abgleich</dt><dd>{{ synced }}</dd></template>
        </dl>
        <p v-if="!s.is.canStart" role="alert">Zum Teilen am Rechner „Sessions starten“ erlauben.</p>
        <p v-else-if="s.is.offline" role="alert">Getrennt. Verbinde den Rechner, um das Teilen zu ändern.</p>
        <UButton v-else-if="!s.sharing[project]" block @click="turnOn">Einschalten</UButton>
        <template v-else>
          <UButton block variant="soft" icon="i-lucide-refresh-cw" :disabled="s.is.offline" @click="((synced = 'eben von Hand'), say('Abgeglichen, nichts Neues'))">Jetzt abgleichen</UButton>
          <UButton block color="neutral" variant="outline" @click="((s.sharing[project] = false), say('Teilen ist aus'))">Ausschalten</UButton>
        </template>
      </template>
    </div>
  </ScreenBody>
</template>
