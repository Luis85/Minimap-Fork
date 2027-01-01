<script setup lang="ts">
/** Entwurf der Ansicht „Einstellungen › Checks“ (checks/14); alle Daten sind erfunden. */
import { Bot, CircleCheck, CircleX, KeyRound, ShieldQuestionMark } from '@lucide/vue'
import UButton from '@nuxt/ui/components/Button.vue'
import { onScopeDispose, ref } from 'vue'
import SwitchButton from '../../../../src/renderer/src/components/ui/SwitchButton.vue'
import ScreenDock from '../../../../src/renderer/src/phone/components/frame/ScreenDock.vue'
import GroupTitle from '../../../../src/renderer/src/phone/components/ui/GroupTitle.vue'
import RowButton from '../../../../src/renderer/src/phone/components/ui/RowButton.vue'
import { ArrowLeft } from '@lucide/vue'

const seite = ref(location.hash.slice(1) || 'liste')
const lesen = () => (seite.value = location.hash.slice(1) || 'liste')
addEventListener('hashchange', lesen)
onScopeDispose(() => removeEventListener('hashchange', lesen))
const zu = (ziel: string) => (location.hash = ziel)
const an = ref(false)
const TITEL: Record<string, string> = { liste: 'Checks', check: 'Links in der Doku', automatik: 'Links in der Doku', zugriff: 'Zugriff für Codex' }
const LAEUFE = [
  { wann: 'Heute, 9:12', ergebnis: 'Bestanden', dauer: '12 s' },
  { wann: 'Gestern, 17:40', ergebnis: 'Durchgefallen', dauer: '9 s' },
  { wann: 'Gestern, 11:05', ergebnis: 'Bestanden', dauer: '11 s' }
]
</script>

<template>
  <section class="screen flex flex-col">
    <header class="flex min-h-14 flex-none items-center gap-1 px-2 py-1.5">
      <UButton :icon="ArrowLeft" color="neutral" variant="ghost" square aria-label="Zurück" @click="zu(seite === 'automatik' ? 'check' : 'liste')" />
      <div class="min-w-0 flex-1">
        <h1 class="m-0 text-lg leading-tight font-bold text-highlighted">{{ TITEL[seite] }}</h1>
        <div class="text-sm text-muted">shop-app</div>
      </div>
    </header>

    <main v-if="seite === 'liste'" class="min-h-0 flex-1 overflow-y-auto px-2 pb-6">
      <GroupTitle>Wartet auf dich</GroupTitle>
      <RowButton title="Datenbank-Migration" :icon="ShieldQuestionMark"><span class="text-warning">Geändert, Freigabe fehlt</span></RowButton>
      <RowButton title="Codex möchte Checks bearbeiten" :icon="KeyRound" @click="zu('zugriff')">Zugriff erteilen oder ablehnen</RowButton>
      <GroupTitle>Laufen bei Pull Requests</GroupTitle>
      <RowButton title="Vor dem Merge" :icon="CircleCheck"><span class="text-success">Bestanden</span><span>4 min 40 s</span><span>Pflicht</span></RowButton>
      <RowButton title="Bundle-Größe" :icon="CircleX"><span class="text-error">Durchgefallen</span><span>23 s</span></RowButton>
      <GroupTitle>Nur von Hand</GroupTitle>
      <RowButton title="Links in der Doku" :icon="CircleCheck" @click="zu('check')"><span class="text-success">Bestanden</span><span>12 s</span></RowButton>
    </main>

    <main v-else-if="seite === 'zugriff'" class="min-h-0 flex-1 overflow-y-auto px-4 pb-6">
      <p class="mt-3 mb-0">Codex bittet um Zugriff auf dieses Projekt: „Ich will mit dir die Checks für Pull Requests anlegen.“</p>
      <h2 class="mt-6 mb-1 text-sm font-semibold text-muted">Danach darf Codex</h2>
      <ul class="m-0 grid gap-2 pl-5"><li>Checks anlegen, ändern und entfernen</li><li>freigegebene Checks starten und abbrechen</li><li>in diesem Projekt auch Sessions steuern, Tickets und Workflows ändern</li></ul>
      <h2 class="mt-6 mb-1 text-sm font-semibold text-muted">Das bleibt bei dir</h2>
      <ul class="m-0 grid gap-2 pl-5"><li>Inhalte freigeben</li><li>Checks bei Pull Requests einschalten</li></ul>
    </main>

    <main v-else class="min-h-0 flex-1 overflow-y-auto px-4 pb-6">
      <p class="mt-3 mb-0"><span class="font-semibold text-success">Bestanden</span> · heute, 9:12 · 12 s</p>
      <p class="mt-1 mb-0 text-sm text-muted">Meist 11 s in den letzten 30 Tagen</p>
      <h2 class="mt-6 mb-1 text-sm font-semibold text-muted">Bei Pull Requests</h2>
      <div class="-ml-1.5"><SwitchButton class="schalter" :on="an" label="Von selbst starten" @toggle="an ? (an = false) : zu('automatik')" /></div>
      <p class="mt-1 mb-0 text-sm text-muted">Nicht Pflicht. Das steht in der Datei des Checks; ändern kann es dein Agent.</p>
      <h2 class="mt-6 mb-1 text-sm font-semibold text-muted">Freigabe</h2>
      <div class="flex min-h-11 items-center justify-between gap-3"><span>Für diesen Inhalt freigegeben</span><UButton color="neutral" variant="ghost">Entziehen</UButton></div>
      <h2 class="mt-6 mb-1 text-sm font-semibold text-muted">Letzte Läufe</h2>
      <div v-for="lauf in LAEUFE" :key="lauf.wann" class="flex min-h-11 items-center justify-between gap-3">
        <span>{{ lauf.wann }}</span><span class="text-sm" :class="lauf.ergebnis === 'Bestanden' ? 'text-muted' : 'text-error'">{{ lauf.ergebnis }} · {{ lauf.dauer }}</span>
      </div>
    </main>

    <ScreenDock v-if="seite === 'liste'" choice><UButton :icon="Bot">Check mit Agent entwickeln</UButton></ScreenDock>
    <ScreenDock v-else-if="seite === 'check'" choice>
      <UButton :icon="Bot" color="neutral" variant="outline">Mit Agent ändern</UButton><UButton>Jetzt starten</UButton>
    </ScreenDock>
    <ScreenDock v-else-if="seite === 'automatik'" choice>
      <p>Bei jedem neuen Pull Request von selbst starten? Der Check läuft dann auf deinem Rechner, ohne dich zu fragen, solange sein Inhalt freigegeben ist.</p>
      <UButton color="neutral" variant="outline" @click="zu('check')">Abbrechen</UButton><UButton @click="((an = true), zu('check'))">Ja, einschalten</UButton>
    </ScreenDock>
    <ScreenDock v-else choice><UButton color="neutral" variant="outline">Ablehnen</UButton><UButton>Zugriff erteilen</UButton></ScreenDock>
  </section>
</template>

<style scoped>
.schalter {
  display: flex;
  width: calc(100% + 12px);
  height: 44px;
  font-size: var(--text-base);
}
.schalter :deep(.word) {
  flex: 1;
  text-align: left;
  color: var(--text);
}
</style>
