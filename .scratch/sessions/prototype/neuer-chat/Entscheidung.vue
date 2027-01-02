<script setup lang="ts">
/**
 * Eine Entscheidung im Verlauf, nach `NativeInteractionCard.vue` der App und mit ihren Wörtern: wählen ändert nur die Auswahl, erst
 * „Senden“ antwortet. Eigene Antwort und Rückfrage schreibt man im Composer. Danach bleibt eine Zeile mit dem Ergebnis.
 */
import { ListTodo } from '@lucide/vue'
import { computed } from 'vue'
import { useMessages } from '@src/renderer/src/composables/use-i18n'
import type { Decision } from './teile'
import type { texts } from './texte'

const props = defineProps<{ row: Decision; words: (typeof texts)['de'] }>()
const emit = defineEmits<{ choose: [option: string]; send: []; own: []; ask: []; decline: [] }>()
const messages = useMessages()
const chat = computed(() => messages.value.interactions.chat)
const answerable = computed(() => props.row.state === 'open')
</script>

<template>
  <section class="karte" tabindex="-1" :data-card="row.id" :aria-label="`${chat.kind.decision}: ${row.title}, ${words.card.decision[row.state]}`">
    <header><ListTodo :size="15" aria-hidden="true" /> <strong>{{ row.title }}</strong> <span>{{ words.card.decision[row.state] }}</span></header>
    <p v-if="row.result" class="ergebnis">{{ row.result }}</p>
    <template v-if="answerable">
      <fieldset>
        <legend>{{ row.question }}</legend>
        <label v-for="option in row.options" :key="option"><input type="radio" :name="row.id" :checked="row.chosen === option" @change="emit('choose', option)" /> {{ option }}</label>
      </fieldset>
      <div class="knoepfe">
        <button type="button" class="button" :disabled="!row.chosen" @click="emit('send')">{{ words.card.send }}</button>
        <button type="button" class="button quiet" @click="emit('own')">{{ chat.own }}</button>
        <button type="button" class="button quiet" @click="emit('ask')">{{ chat.ask }}</button>
        <button type="button" class="button quiet" @click="emit('decline')">{{ words.ask.deny }}</button>
      </div>
    </template>
  </section>
</template>

<style scoped src="./karte.css"></style>
