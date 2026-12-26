<script setup lang="ts">
/** Zugang: Koppeln (Z1), Warten auf den Rechner (Z2) und Zugriff beendet (Z3). */
import { computed, ref, watch } from 'vue'
import { here, openTab, s, swap } from '../store'

const code = ref<string[]>([])
const wrong = ref(0)
const view = computed(() => here.value.view)
watch(code, (digits) => {
  if (digits.length < 6 || digits.some((digit) => !digit)) return
  if (digits.join('') === '426813') swap('Z2')
  else {
    wrong.value += 1
    code.value = []
  }
})
function confirmed() {
  s.paired = true
  s.project = undefined
  openTab('H1')
}
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col justify-center gap-6 overflow-y-auto p-6">
    <template v-if="view === 'Z1'">
      <div>
        <h1 class="text-2xl font-bold text-highlighted">Mit deinem Rechner verbinden</h1>
        <p class="mt-2 text-muted">Der Zugangscode steht am Rechner neben dem QR-Code.</p>
      </div>
      <UFormField label="Zugangscode" :error="wrong ? (wrong < 5 ? `Der Code stimmt nicht. Noch ${5 - wrong} Versuche.` : 'Diese Einladung ist zu Ende. Fordere am Rechner einen neuen Code an.') : undefined">
        <UPinInput v-model="code" :length="6" type="text" inputmode="numeric" otp size="xl" :disabled="wrong >= 5" :ui="{ root: 'flex w-full gap-1.5', base: 'h-13 min-w-0 flex-1 text-xl' }" class="w-full max-w-80" />
      </UFormField>
      <p class="text-sm text-dimmed">Beispielcode im Clickdummy: 426813</p>
    </template>
    <template v-else-if="view === 'Z2'">
      <div>
        <h1 class="text-2xl font-bold text-highlighted">Jetzt am Rechner bestätigen</h1>
        <p class="mt-2 text-muted">Vergleiche diese Kennung. Am Rechner wählst du, welche Projekte dieses Handy sieht.</p>
      </div>
      <p class="rounded-xl border border-accented bg-elevated py-6 text-center font-mono text-4xl font-bold tracking-[0.2em] text-highlighted">{{ s.deviceName }}</p>
      <div class="grid gap-2">
        <UButton block @click="confirmed">Am Rechner bestätigt (Beispiel)</UButton>
        <UButton block color="neutral" variant="ghost" @click="swap('Z1')">Abbrechen</UButton>
      </div>
    </template>
    <UEmpty v-else icon="i-lucide-lock" title="Zugriff beendet" description="Der Rechner hat dieses Handy entfernt, oder die Kopplung ist nach 90 Tagen abgelaufen. Laufende Chats arbeiten am Rechner weiter." variant="naked" :actions="[{ label: 'Neu koppeln', onClick: () => swap('Z1') }]" />
  </div>
</template>
