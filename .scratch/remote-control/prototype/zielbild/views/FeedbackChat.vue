<script setup lang="ts">
/** Der Feedback-Chat (F1): getrennt vom Projekt, das Ziel ist immer Minimap. */
import { computed } from 'vue'
import MessageBox from '../parts/MessageBox.vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import { back, go, s } from '../store'
const talk = computed(() => s.feedback)
const starts = ['Etwas funktioniert nicht', 'Ich habe eine Idee', 'Eine Rückmeldung']
function send(text: string) {
  const first = !talk.value.messages.length
  talk.value.messages.push({ from: 'me', text })
  if (first) {
    talk.value.title = text.slice(0, 70)
    setTimeout(() => talk.value.messages.push({ from: 'agent', text: 'Was hättest du stattdessen erwartet? Du kannst die Frage überspringen.' }), 700)
  } else review()
}
function review() {
  talk.value.body = talk.value.messages.filter(({ from }) => from === 'me').map(({ text }) => text).join('\n\n')
  go('F2')
}
function again() {
  s.feedback = { messages: [], title: '', body: '', issue: undefined, unclear: false }
}
</script>

<template>
  <ScreenTop title="Feedback zu Minimap">getrennt von deinem Projekt</ScreenTop>
  <ScreenBody :at-end="talk.messages.length">
    <div class="grid gap-4 p-4">
      <p class="leading-relaxed">Was ist dir aufgefallen? Daraus wird ein öffentliches Issue für Minimap. Vor dem Senden siehst du jedes Wort.</p>
      <div v-if="!talk.messages.length" class="flex flex-wrap gap-2"><UButton v-for="one in starts" :key="one" color="neutral" variant="outline" @click="s.drafts['feedback'] = `${one}: `">{{ one }}</UButton></div>
      <p v-for="(message, index) in talk.messages" :key="index" :class="message.from === 'me' ? 'ml-10 justify-self-end rounded-2xl rounded-br-md bg-accented px-4 py-2.5' : 'leading-relaxed'">{{ message.text }}</p>
      <template v-if="talk.issue">
        <UAlert color="success" variant="subtle" icon="i-lucide-check" :title="`Issue #${talk.issue} ist angelegt`" :description="talk.title" />
        <div class="grid grid-cols-2 gap-2"><UButton @click="back">Zurück zur Arbeit</UButton><UButton color="neutral" variant="outline" @click="again">Neues Feedback</UButton></div>
      </template>
      <UButton v-else-if="talk.messages.length > 1" block variant="soft" @click="review">{{ talk.body ? 'Weiter zum Entwurf' : 'Überspringen und prüfen' }}</UButton>
    </div>
  </ScreenBody>
  <MessageBox v-if="!talk.issue" place="feedback" label="Was ist dir aufgefallen?" @send="send" />
</template>
