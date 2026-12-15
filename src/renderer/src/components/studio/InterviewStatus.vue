<script setup lang="ts">
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useInterviewsStore } from '../../stores/interviews'
const store = useInterviewsStore()
const messages = useMessages()
const w = computed(() => messages.value.studio.interview)
const talk = computed(() => store.current)
</script>
<template>
  <div v-if="store.saveError" role="alert">
    {{ w.unsaved }} · {{ w[store.saveError] }}
    <button type="button" class="button" @click="store.persist()">{{ w.retry }}</button>
  </div>
  <div v-if="store.busy" role="status">{{ w.busy }}</div>
  <div v-else-if="talk?.pending" role="alert">
    {{ store.error ? w[store.error] : w.pending }}
    <button type="button" class="button" data-interview-retry @click="store.ask()">{{ w.retry }}</button>
  </div>
  <div v-else-if="store.error" role="alert">{{ w[store.error] }}</div>
</template>
