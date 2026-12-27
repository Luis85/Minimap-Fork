<script setup lang="ts">
/** Der Entwurf einer Idee (C5): Ergebnis, Entscheidungen, offene Fragen und Tickets, bevor daraus ein Draft-PR wird. */
import { computed } from 'vue'
import FirstDraft from '../parts/FirstDraft.vue'
import { firstChat } from '../first-project'
import ScreenDock from '../../../../../src/renderer/src/phone/components/frame/ScreenDock.vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import { back, chatOf, checkingPull, go, here, ideaFor, pullOf, s, visiblePull } from '../store'

const chat = computed(() => chatOf(here.value.id))
const pull = computed(() => pullOf(chat.value?.pull))
const unavailable = computed(() =>
  s.is.noBacklog
    ? 'Das Backlog ist am Rechner ausgeschaltet.'
    : pull.value && !visiblePull(pull.value)
      ? 'Der PR ist in diesem Ordner nicht verfügbar.'
      : undefined
)
const plan = computed(() => chat.value && ideaFor(chat.value))
const parts = computed(() =>
  plan.value
    ? [
        { title: 'Ergebnis', lines: [plan.value.result] },
        { title: 'Entschieden', lines: [plan.value.decision] },
        { title: 'Offen', lines: chat.value?.request ? [chat.value.request.text] : ['Nichts'] },
        { title: 'Tickets', lines: plan.value.tickets }
      ]
    : []
)
</script>

<template>
  <FirstDraft v-if="s.first && chat?.id === firstChat" />
  <template v-else>
    <ScreenTop title="Entwurf">{{ chat?.title }}</ScreenTop>
    <ScreenBody tabindex="0" role="region" aria-label="Entwurf der Idee">
      <div class="grid gap-5 p-4">
        <section v-for="part in parts" :key="part.title">
          <h2 class="mb-1 text-lg font-bold text-highlighted">{{ part.title }}</h2>
          <p v-if="part.lines.length === 1" class="leading-relaxed">{{ part.lines[0] }}</p>
          <ul v-else class="grid gap-2">
            <li v-for="line in part.lines" :key="line" class="rounded-lg border border-default bg-elevated px-3 py-2">
              {{ line }}
            </li>
          </ul>
        </section>
      </div>
    </ScreenBody>
    <ScreenDock class="form-actions grid">
      <p v-if="unavailable" class="text-sm text-muted">{{ unavailable }}</p>
      <p v-else-if="!s.is.canStart && !chat?.pull" role="alert">Erlaube am Rechner „Sessions starten“.</p>
      <p v-else-if="chat?.request" class="text-sm text-muted">
        Eine Frage ist noch offen. Du kannst den PR anlegen. Der Autopilot wartet auf die Antwort.
      </p>
      <div class="grid grid-cols-2 gap-2">
        <UButton class="only:col-span-full" color="neutral" variant="outline" @click="back">Weiter klären</UButton>
        <UButton v-if="!unavailable && pull" @click="go('B2', pull.id)">Zum Pull Request</UButton>
        <UButton v-else-if="!unavailable" :disabled="!s.is.canStart" @click="go('C7', chat?.id)">{{
          checkingPull(chat?.id) ? 'PR-Status prüfen' : 'PR-Entwurf prüfen'
        }}</UButton>
      </div>
    </ScreenDock>
  </template>
</template>
