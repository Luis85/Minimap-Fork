<script setup lang="ts">
/** Zugang: Koppeln (Z1), Warten auf den Rechner (Z2) und Zugriff beendet (Z3). */
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import { look } from '../review'
import { here, openTab, s, swap } from '../store'

const pin = useTemplateRef<{ inputsRef: { $el: HTMLInputElement }[] }>('pin')
const code = ref<number[]>([])
const wrong = ref(0)
const view = computed(() => here.value.view)
watch(code, (digits) => {
  if (digits.join('').length !== 6) return
  if (digits.join('') === '426813') swap('Z2')
  else {
    wrong.value += 1
    code.value = []
    if (wrong.value < 5) nextTick(() => pin.value?.inputsRef[0]?.$el.focus())
  }
})
function tryNewCode() {
  wrong.value = 0
  nextTick(() => pin.value?.inputsRef[0]?.$el.focus())
}
function fromCode() {
  s.is.qr = false
  swap('Z2')
}
function confirmed() {
  s.paired = true
  s.project = undefined
  openTab('H1')
}
</script>

<template>
  <div class="mx-auto flex w-full max-w-[352px] min-h-0 flex-1 flex-col justify-center-safe gap-6 overflow-y-auto px-4 py-6">
    <template v-if="view === 'Z1' && s.is.qr">
      <div>
        <h1 class="text-2xl font-bold text-highlighted">Wo möchtest du dich verbinden?</h1>
        <p class="mt-2 text-muted">Der QR-Code enthält den Zugang. Du brauchst keine Ziffern einzutippen.</p>
      </div>
      <div class="grid gap-2">
        <UButton block @click="fromCode">In Safari öffnen</UButton>
        <UButton block color="neutral" variant="outline" @click="fromCode">Hier verbinden</UButton>
      </div>
      <p class="text-sm text-muted">Beispiel für iPhone und iPad. Du bleibst im Clickdummy.</p>
    </template>
    <template v-else-if="view === 'Z1'">
      <div>
        <h1 class="text-2xl font-bold text-highlighted">{{ look('Z1')?.heading || 'Mit deinem Rechner verbinden' }}</h1>
        <p class="mt-2 text-muted">Der Zugangscode steht am Rechner neben dem QR-Code.</p>
      </div>
      <UFormField
        label="Zugangscode"
        :error="
          wrong
            ? wrong === 4
              ? 'Der Code stimmt nicht. Noch ein Versuch.'
              : wrong < 5
                ? `Der Code stimmt nicht. Noch ${5 - wrong} Versuche.`
                : 'Diese Einladung ist zu Ende. Fordere am Rechner einen neuen Code an.'
            : undefined
        "
      >
        <UPinInput
          ref="pin"
          v-model="code"
          :length="6"
          type="number"
          inputmode="numeric"
          otp
          size="xl"
          :disabled="wrong >= 5"
          :ui="{ root: 'pin-code grid w-full grid-cols-6 gap-1', base: 'h-13 min-w-11 w-full px-0 text-xl' }"
          class="w-full max-w-80"
        />
      </UFormField>
      <UButton v-if="wrong >= 5" @click="tryNewCode">Neuen Code eingeben</UButton>
      <p class="text-sm text-dimmed">Beispielcode im Clickdummy: 426813</p>
    </template>
    <template v-else-if="view === 'Z2'">
      <div>
        <h1 class="text-2xl font-bold text-highlighted">{{ look('Z2')?.heading || 'Jetzt am Rechner bestätigen' }}</h1>
        <p class="mt-2 text-muted">Vergleiche diese Kennung. Am Rechner wählst du, welche Projekte dieses Handy sieht.</p>
      </div>
      <p
        class="rounded-xl border border-accented bg-elevated py-6 text-center font-mono text-4xl font-bold tracking-[0.2em] text-highlighted"
      >
        {{ s.deviceName }}
      </p>
      <div class="grid gap-2">
        <UButton block @click="confirmed">Am Rechner bestätigt (Beispiel)</UButton>
        <UButton block color="neutral" variant="ghost" @click="swap('Z1')">Abbrechen</UButton>
      </div>
    </template>
    <UEmpty
      v-else
      :as="{ title: 'h1' }"
      icon="i-lucide-lock"
      :title="look('Z3')?.heading || 'Zugriff beendet'"
      description="Der Rechner hat dieses Handy entfernt, oder die Kopplung ist nach 90 Tagen abgelaufen. Laufende Chats arbeiten am Rechner weiter."
      variant="naked"
      :actions="[{ label: 'Neu koppeln', onClick: () => swap('Z1') }]"
    />
  </div>
</template>
