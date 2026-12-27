<script setup lang="ts">
/** Freigabe C (235). Die Bitte kommt von Minimap, der genaue Inhalt steht davon abgesetzt. */
import { ref, watch } from 'vue'
import { useTapGuard } from '../../../../../src/renderer/src/phone/composables/use-tap-guard'
import type { Request } from '../data'
import { s } from '../store'

const props = defineProps<{ request: Request }>()
defineEmits<{ decide: [choice: 'once' | 'session' | 'all' | 'no' | 'stop'] }>()
const confirmAll = ref(false)
const fresh = useTapGuard(() => props.request)
watch(
  () => props.request,
  () => (confirmAll.value = false)
)
</script>

<template>
  <section
    class="approval mx-2 mb-1 flex min-h-0 flex-col overflow-y-auto rounded-3xl border border-accented bg-elevated"
    aria-label="Freigabe"
  >
    <div class="min-h-20 overflow-y-auto px-4 py-3">
      <h2 data-question tabindex="-1" class="font-semibold text-highlighted">{{ request.text }}</h2>
      <pre
        v-if="request.command"
        aria-label="Vom Agenten"
        class="mt-2 rounded-lg bg-default px-3 py-2 font-mono text-sm wrap-anywhere whitespace-pre-wrap"
      ><span class="sr-only">Vom Agenten · </span>{{ request.command }}</pre>
    </div>
    <p v-if="!s.is.canApprove" class="px-4 pb-4">Erlaube am Rechner „Freigaben und Terminaleingaben“.</p>
    <p v-else-if="s.is.offline" class="px-4 pb-4">Getrennt. Verbinde den Rechner und prüfe die Anfrage erneut.</p>
    <div v-else-if="confirmAll" class="shrink-0 p-3">
      <p class="mb-2">Alle weiteren Befehle in diesem Chat ohne Rückfrage ausführen?</p>
      <UButton block color="neutral" variant="outline" @click="confirmAll = false">Abbrechen</UButton>
      <UButton block color="warning" variant="ghost" @click="$emit('decide', 'all')">Alles erlauben</UButton>
    </div>
    <fieldset v-else :disabled="fresh" class="grid shrink-0 divide-y divide-default px-3 pb-1">
      <UButton color="primary" variant="ghost" icon="i-lucide-check" @click="$emit('decide', 'once')">Einmal erlauben</UButton>
      <UButton color="neutral" variant="ghost" icon="i-lucide-message-circle" @click="$emit('decide', 'session')"
        ><span
          >Für diese Session erlauben<span v-if="request.command" class="block text-sm font-normal text-muted"
            >Nur diesen Befehl</span
          ></span
        ></UButton
      >
      <UButton color="neutral" variant="ghost" icon="i-lucide-shield-alert" @click="confirmAll = true">Alles erlauben</UButton>
      <UButton color="neutral" variant="ghost" icon="i-lucide-x" @click="$emit('decide', 'no')">Ablehnen</UButton>
      <UButton color="error" variant="ghost" icon="i-lucide-square" @click="$emit('decide', 'stop')">Lauf anhalten</UButton>
    </fieldset>
  </section>
</template>

<style scoped>
.approval {
  max-height: min(460px, 70dvh);
}
.approval fieldset button {
  justify-content: start;
  border-radius: 0;
  padding-inline: 8px;
  text-align: left;
}
</style>
