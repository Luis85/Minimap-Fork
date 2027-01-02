<script setup lang="ts">
/**
 * Koppeln mit dem Einmalcode vom Rechner. Mit dem QR-Code geht es von selbst, auf dem iPhone nach der Wahl, ob in Safari
 * oder in diesem Browser (`invitation.ts`).
 */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed, nextTick, ref, useId, useTemplateRef, watch } from 'vue'
import { pastesOnTap, readClipboard } from '../../clipboard'
import { useConnection } from '../../composables/use-connection'
import { useRemoteText } from '../../composables/use-remote-text'
import { CODE_DIGITS, codeIn } from '../../pairing/code'
import { safariAddress } from '../../pairing/invitation'
import CodeField from './CodeField.vue'

const t = useRemoteText()
const { pair, pairing, problem, offered } = useConnection()
const { host } = location
const code = ref('')
const field = useTemplateRef<{ focus: () => void }>('field')
const [input, message] = [useId(), useId()]
/** Warum aus der Zwischenablage nichts ins Feld kam. */
const unfit = ref('')
const said = computed(() => unfit.value || (problem.value && t.value[problem.value]))

/** Die letzte Ziffer genügt. Der Code bleibt stehen, bis der Rechner antwortet; danach beginnt er von vorn. */
watch(code, async (digits) => {
  unfit.value = ''
  if (digits.length !== CODE_DIGITS || pairing.value) return
  await pair(digits)
  code.value = ''
  await nextTick()
  if (problem.value) field.value?.focus()
})
function insert(text: string): void {
  const found = codeIn(text)
  if (found) code.value = found
  else unfit.value = t.value.codeNotFound
}
/** Die Zwischenablage wird gerade gelesen: Ein zweiter Tipp löste denselben Code noch einmal ein. */
const reading = ref(false)
async function paste(): Promise<void> {
  if (reading.value) return
  reading.value = true
  const found = await readClipboard()
  reading.value = false
  if (pairing.value) return
  if ('images' in found) insert(found.text)
  else unfit.value = found.reason ? t.value.images.problem[found.reason] : ''
}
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
    <div v-else class="grid grid-cols-[minmax(0,1fr)] gap-1.5">
      <label class="text-sm font-medium" :for="input">{{ t.code }}</label>
      <CodeField
        :id="input"
        ref="field"
        v-model="code"
        :busy="pairing"
        :invalid="!!said"
        :message="said ? message : undefined"
        @insert="insert"
      />
      <UButton
        v-if="pastesOnTap()"
        class="mt-2 justify-self-start"
        color="neutral"
        variant="outline"
        :disabled="pairing || reading"
        @mousedown.prevent
        @click="paste"
        >{{ t.images.paste }}</UButton
      >
    </div>
    <!-- Der Platz bleibt frei, damit eine Meldung nichts verschiebt. -->
    <div class="min-h-10 text-sm">
      <p v-if="said" :id="message" class="m-0 text-error" role="alert">{{ said }}</p>
      <p v-else-if="pairing" class="m-0 text-muted" role="status">{{ t.busy }}</p>
    </div>
  </main>
</template>
