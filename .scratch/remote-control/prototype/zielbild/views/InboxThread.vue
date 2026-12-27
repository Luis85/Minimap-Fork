<script setup lang="ts">
/** Eine Unterhaltung (I2). Jede Nachricht bleibt lokal, bis man genau sie öffentlich teilt (#388). */
import { computed, ref } from 'vue'
import type { Letter } from '../data'
import BottomSheet from '../parts/BottomSheet.vue'
import MessageBox from '../parts/MessageBox.vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import { go, here, s, say } from '../store'

const thread = computed(() => s.threads.find(({ id }) => id === here.value.id))
const choice = computed({
  get: () => thread.value?.choice,
  set: (value: string | undefined) => { if (thread.value) thread.value.choice = value }
})
const isPublic = ref(false)
const checking = ref<string>()
const reachWords = { local: 'Lokal', pending: 'Ausstehend', published: 'Veröffentlicht' }

function deliver(text: string, shared: boolean) {
  const one = thread.value!
  delete s.drafts[one.id]
  one.letters.push({ from: 'Du', text, reach: shared ? 'pending' : 'local' })
  const letter = one.letters.at(-1) as Letter
  if (shared && !s.is.offline) setTimeout(() => (letter.reach = 'published'), 1200)
  if (one.needsYou) {
    one.needsYou = false
    setTimeout(() => one.letters.push({ from: one.agent, text: 'Danke. Ich lege die Tickets danach an.', reach: 'local' }), 1500)
  }
  choice.value = undefined
  isPublic.value = false
  checking.value = undefined
}
function send(text: string) {
  const full = choice.value ? (text ? `${choice.value}. ${text}` : choice.value) : text
  if (isPublic.value) checking.value = full
  else deliver(full, false)
}
function wantPublic(on: boolean) {
  if (on && thread.value && (!s.sharing[thread.value.project] || s.is.noGit)) {
    go('I3')
    return
  }
  isPublic.value = on
}
const doOrder = (state: 'running' | 'stopped') => {
  if (thread.value?.order) thread.value.order.state = state
  say(state === 'running' ? 'Auftrag gestartet' : 'Auftrag gestoppt')
}
</script>

<template>
  <template v-if="thread">
    <ScreenTop :title="thread.title">mit {{ thread.agent }}</ScreenTop>
    <ScreenBody :at-end="thread.letters.length">
      <div class="grid gap-3 p-4">
        <article v-for="(letter, index) in thread.letters" :key="index" class="rounded-xl border border-default bg-elevated px-4 py-3">
          <p class="flex justify-between gap-2 text-sm text-muted">
            <b>{{ letter.from }}{{ letter.fromGit ? ' · aus Git' : '' }}</b>
            <span class="flex items-center gap-1" :class="letter.reach === 'published' ? 'text-success' : letter.reach === 'pending' && 'text-warning'"><UIcon :name="letter.reach === 'published' ? 'i-lucide-globe' : letter.reach === 'pending' ? 'i-lucide-clock' : 'i-lucide-lock'" class="size-4" />{{ reachWords[letter.reach ?? 'local'] }}</span>
          </p>
          <p class="mt-1 leading-relaxed">{{ letter.text }}</p>
        </article>
        <section v-if="thread.order" class="rounded-xl border border-default p-4">
          <h2 class="font-semibold text-highlighted">Auftrag</h2>
          <p class="mt-1">{{ thread.order.text }}</p>
          <p class="mt-1 text-sm text-muted">{{ { waiting: 'wartet auf den Start', running: 'läuft', stopped: 'gestoppt' }[thread.order.state] }}</p>
          <div v-if="s.is.canStart" class="mt-3 flex gap-2">
            <UButton v-if="thread.order.state !== 'running'" variant="soft" @click="doOrder('running')">Starten</UButton>
            <UButton v-else color="neutral" variant="outline" @click="doOrder('stopped')">Stoppen</UButton>
          </div>
        </section>
      </div>
    </ScreenBody>
    <div v-if="s.is.canStart" class="border-t border-default">
      <div v-if="thread.needsYou && thread.options" class="grid gap-2 px-3 pt-3">
        <UButton v-for="option in thread.options" :key="option" block color="neutral" :variant="choice === option ? 'soft' : 'outline'" :icon="choice === option ? 'i-lucide-check' : undefined" :aria-pressed="choice === option" @click="choice = option">{{ option }}</UButton>
        <UButton v-if="choice && !s.drafts[thread.id]?.trim()" block @click="send('')">Entscheidung senden</UButton>
      </div>
      <MessageBox keep :place="thread.id" :label="thread.options && thread.needsYou ? 'Notiz (optional)' : 'Antwort'" @send="send">
        <template #tools>
          <UButton color="neutral" variant="ghost" :icon="isPublic ? 'i-lucide-globe' : 'i-lucide-lock'" :class="isPublic && 'text-warning'" :aria-pressed="isPublic" @click="wantPublic(!isPublic)">{{ isPublic ? 'Öffentlich' : 'Lokal' }}</UButton>
        </template>
      </MessageBox>
    </div>
    <p v-else class="p-3 text-muted">Erlaube am Rechner „Sessions starten“, um zu antworten.</p>
    <BottomSheet :open="!!checking" title="Öffentlich teilen?" :description="`Lesbar für alle mit Zugriff auf beispiel/${thread.project}. Zurückholen lässt sich die Nachricht nicht.`" @update:open="checking = undefined">
      <p class="rounded-lg border border-default bg-muted p-3">{{ checking }}</p>
      <div class="mt-4 grid grid-cols-2 gap-2"><UButton @click="deliver(checking!, true)">Veröffentlichen</UButton><UButton color="neutral" variant="outline" @click="deliver(checking!, false)">Nur lokal senden</UButton></div>
    </BottomSheet>
  </template>
</template>
