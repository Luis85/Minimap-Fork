<script setup lang="ts">
/** Eine Unterhaltung (I2). Jede Nachricht bleibt lokal, bis man genau sie öffentlich teilt (#388). */
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import type { Letter } from '../data'
import BottomSheet from '../parts/BottomSheet.vue'
import MessageBox from '../parts/MessageBox.vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import { go, here, linked, newId, onSync, projectRepo, s, say } from '../store'

const thread = computed(() => s.threads.find(({ id }) => id === here.value.id))
const choice = computed({
  get: () => thread.value?.choice,
  set: (value: string | undefined) => {
    if (thread.value) thread.value.choice = value
  }
})
const isPublic = ref(false)
const checking = computed({
  get: () => s.publicPreview,
  set: (value: string | undefined) => {
    s.publicPreview = value
  }
})
onBeforeUnmount(() => {
  s.publicPreview = undefined
})
const asking = computed(() => !!thread.value?.needsYou && !!thread.value.options && !choice.value)
const sendChoice = computed(() => !!choice.value && !!thread.value && !s.drafts[thread.value.id]?.trim())
const mayShare = computed(() => !!thread.value && s.is.canStart && !s.is.noGit && s.sharing[thread.value.project] && !asking.value)
watch(mayShare, (enabled) => {
  if (enabled || !isPublic.value) return
  isPublic.value = false
  checking.value = undefined
  say('Diese Nachricht bleibt lokal.')
})
const reachWords = { local: 'Lokal', pending: 'Ausstehend', published: 'Veröffentlicht' }

function deliver(text: string, shared: boolean) {
  const one = thread.value!
  if (!s.is.canStart || s.is.offline || (shared && !mayShare.value)) return
  const decided = one.needsYou && !asking.value
  delete s.drafts[one.id]
  const id = newId('brief')
  one.letters.push({ id, from: 'Du', text, reach: shared ? 'pending' : 'local' })
  const letter = one.letters.at(-1) as Letter
  if (shared)
    setTimeout(() => {
      if (!s.is.offline && !s.is.noGit && s.sharing[one.project]) letter.reach = 'published'
    }, 1200)
  if (decided) {
    one.decisionId = id
    one.needsYou = false
    onSync(() => one.letters.push({ from: one.agent, text: 'Danke. Ich lege die Tickets danach an.', reach: 'local' }), 1500)
  }
  if (asking.value) say('Rückfrage gesendet. Die Entscheidung bleibt offen.')
  choice.value = undefined
  isPublic.value = false
  checking.value = undefined
}
function send(text: string) {
  if (s.is.offline || !s.is.canStart) return
  const full = choice.value ? (text ? `${choice.value}. ${text}` : choice.value) : text
  if (isPublic.value && mayShare.value) checking.value = full
  else deliver(full, false)
}
function wantPublic(on: boolean) {
  if (on && thread.value && (!s.sharing[thread.value.project] || s.is.noGit)) {
    go('I3')
    return
  }
  isPublic.value = on && !!mayShare.value
}
const doOrder = (state: 'running' | 'stopped') => {
  if (s.is.offline || !s.is.canStart || !thread.value?.order) return
  thread.value.order.state = state
  say(state === 'running' ? 'Auftrag gestartet' : 'Auftrag gestoppt')
}
</script>

<template>
  <template v-if="thread">
    <ScreenTop :title="thread.title">mit {{ thread.agent }}</ScreenTop>
    <ScreenBody
      role="region"
      aria-label="Nachrichtenverlauf"
      tabindex="0"
      :at-end="thread.letters.length + (sendChoice ? '-wahl' : '')"
    >
      <div role="log" aria-label="Nachrichten" class="grid gap-3 p-4">
        <article
          v-for="(letter, index) in thread.letters"
          :key="index"
          class="rounded-xl border border-default bg-elevated px-4 py-3"
        >
          <p class="flex justify-between gap-2 text-sm text-muted">
            <b>{{ letter.from }}{{ letter.fromGit ? ' · aus Git' : '' }}</b>
            <span
              class="flex items-center gap-1"
              :class="letter.reach === 'published' ? 'text-success' : letter.reach === 'pending' && 'text-warning'"
              ><UIcon
                :name="
                  letter.reach === 'published' ? 'i-lucide-globe' : letter.reach === 'pending' ? 'i-lucide-clock' : 'i-lucide-lock'
                "
                class="size-4"
              />{{ reachWords[letter.reach ?? 'local'] }}</span
            >
          </p>
          <p class="mt-1 leading-relaxed">{{ letter.text }}</p>
        </article>
        <section v-if="thread.order" class="rounded-xl border border-default p-4">
          <h2 class="font-semibold text-highlighted">Auftrag</h2>
          <p class="mt-1">{{ thread.order.text }}</p>
          <p class="mt-1 text-sm text-muted">
            {{ { waiting: 'wartet auf den Start', running: 'läuft', stopped: 'gestoppt' }[thread.order.state] }}
          </p>
          <div v-if="s.is.canStart" class="mt-3 flex gap-2">
            <UButton v-if="thread.order.state !== 'running'" variant="soft" :disabled="s.is.offline" @click="doOrder('running')"
              >Starten</UButton
            >
            <UButton v-else color="neutral" variant="outline" :disabled="s.is.offline" @click="doOrder('stopped')">Stoppen</UButton>
          </div>
        </section>
      </div>
      <div v-if="!linked && s.is.canStart && thread.needsYou && thread.options" class="grid gap-2 px-3 pb-3">
        <UButton
          v-for="option in thread.options"
          :key="option"
          block
          color="neutral"
          :variant="choice === option ? 'soft' : 'outline'"
          :icon="choice === option ? 'i-lucide-check' : undefined"
          :aria-pressed="choice === option"
          @click="choice = choice === option ? undefined : option"
          >{{ option }}</UButton
        >
        <UButton v-if="sendChoice" block :disabled="s.is.offline" @click="send('')">Entscheidung senden</UButton>
      </div>
    </ScreenBody>
    <div v-if="!linked && s.is.canStart" class="border-t border-default">
      <MessageBox
        keep
        :place="thread.id"
        :label="asking ? 'Private Rückfrage' : choice ? 'Notiz (optional)' : 'Antwort'"
        @send="send"
      >
        <template #above>
          <p v-if="s.is.offline" class="px-2 py-1 text-sm text-warning">Getrennt. Auswahl und Text bleiben hier.</p>
          <p v-else-if="asking" class="px-2 py-1 text-sm text-muted">Rückfragen lassen die Wahl offen.</p>
          <p v-else-if="s.is.noGit" class="px-2 py-1 text-sm text-muted">Ohne Git bleiben Nachrichten lokal.</p>
          <p v-else-if="s.sharing[thread.project]" class="px-2 py-1 text-sm" :class="isPublic ? 'text-warning' : 'text-muted'">
            {{ isPublic ? 'Vor dem Teilen prüfst du den Text.' : 'Teilen ist möglich. Zum Teilen auf „Lokal“ tippen.' }}
          </p>
        </template>
        <template #tools>
          <UButton
            color="neutral"
            variant="ghost"
            :disabled="asking || s.is.noGit"
            :icon="isPublic ? 'i-lucide-globe' : 'i-lucide-lock'"
            :class="isPublic && 'text-warning'"
            :aria-pressed="isPublic"
            @click="wantPublic(!isPublic)"
            >{{ isPublic ? 'Öffentlich' : 'Lokal' }}</UButton
          >
        </template>
      </MessageBox>
    </div>
    <p v-else-if="!linked" class="p-3 text-muted">Erlaube am Rechner „Sessions starten“, um zu antworten.</p>
    <BottomSheet
      :open="!!checking"
      title="Öffentlich teilen?"
      :description="`Öffentlich für alle auf ${projectRepo(thread.project)}. Zurückholen lässt sich die Nachricht nicht.`"
      @update:open="checking = undefined"
    >
      <p class="rounded-lg border border-default bg-muted p-3">{{ checking }}</p>
      <div class="mt-4 grid gap-2">
        <UButton :disabled="s.is.offline || !mayShare" @click="deliver(checking!, true)">Veröffentlichen</UButton
        ><UButton color="neutral" variant="outline" :disabled="s.is.offline" @click="deliver(checking!, false)"
          >Nur lokal senden</UButton
        >
      </div>
    </BottomSheet>
  </template>
</template>
