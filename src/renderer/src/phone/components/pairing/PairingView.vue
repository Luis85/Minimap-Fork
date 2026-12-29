<script setup lang="ts">
/**
 * Koppeln mit dem Einmalcode vom Rechner. Mit dem QR-Code geht es von selbst, auf dem iPhone nach der Wahl, ob in Safari
 * oder in diesem Browser (`invitation.ts`).
 */
import UButton from '@nuxt/ui/components/Button.vue'
import UPinInput from '@nuxt/ui/components/PinInput.vue'
import { localeContextInjectionKey } from '@nuxt/ui/composables/useLocale'
import en from '@nuxt/ui/runtime/locale/en.js'
import { computed, nextTick, provide, ref, useId, useTemplateRef, watch } from 'vue'
import { useConnection } from '../../composables/use-connection'
import { useRemoteText } from '../../composables/use-remote-text'
import { safariAddress } from '../../pairing/invitation'

const DIGITS = 6
const t = useRemoteText()
const { pair, pairing, problem, offered } = useConnection()
const { host } = location
const digits = ref<number[]>([])
const pin = useTemplateRef<{ inputsRef: { $el: HTMLInputElement }[] }>('pin')
const error = useId()
// Vorgelesen hat jede Ziffer ihren Namen; Nuxt UI nähme sonst den englischen.
provide(
  localeContextInjectionKey,
  computed(() => ({ ...en, messages: { ...en.messages, pinInput: { input: t.value.codeDigit } } }))
)

/** Die letzte Ziffer genügt. Danach beginnt der Code von vorn. */
async function submit(): Promise<void> {
  const code = digits.value.join('')
  if (code.length !== DIGITS) return
  digits.value = []
  await pair(code)
  await nextTick()
  if (problem.value) pin.value?.inputsRef[0]?.$el.focus()
}
watch(digits, () => void submit())
function connectHere(): void {
  history.replaceState(null, '', '/')
  void pair(offered.value)
}
</script>

<template>
  <main class="m-auto box-border grid w-full grid-cols-[minmax(0,1fr)] max-w-[352px] gap-6 px-4 py-6">
    <h1 class="m-0 text-2xl leading-tight font-bold text-highlighted">{{ t.pairTitle }}</h1>
    <div v-if="offered" class="grid gap-2">
      <UButton block :href="safariAddress(host, offered)" external>{{ t.openInSafari }}</UButton>
      <UButton block color="neutral" variant="outline" :disabled="pairing" @click="connectHere">{{
        t.connectHere
      }}</UButton>
    </div>
    <div
      v-else
      role="group"
      :aria-label="t.code"
      :aria-describedby="problem ? error : undefined"
      :aria-busy="pairing"
      class="grid grid-cols-[minmax(0,1fr)] gap-1.5"
    >
      <span class="text-sm font-medium" aria-hidden="true">{{ t.code }}</span>
      <UPinInput
        ref="pin"
        v-model="digits"
        :length="DIGITS"
        type="number"
        otp
        :disabled="pairing"
        :color="problem ? 'error' : 'primary'"
        :highlight="!!problem"
        :ui="{ root: 'flex w-full gap-1', base: 'h-13 min-h-13 w-11 min-w-11 flex-1 text-xl' }"
      />
    </div>
    <p v-if="problem" :id="error" class="m-0 text-sm text-error" role="alert">{{ t[problem] }}</p>
    <p v-else-if="pairing" class="m-0 text-sm text-muted" role="status">{{ t.busy }}</p>
  </main>
</template>
