<script setup lang="ts">
/**
 * Die Anmeldekarte (mehrere-konten/25): ein Zugang, sein Zustand als Wort und der nächste Schritt. Dahinter läuft immer
 * der Weg des Anbieters. Am Rechner öffnet dessen Befehl den Browser, und das Terminal erscheint erst auf Klick; am Handy
 * (`phone`) stehen Link und Code in der Karte. Der Browser und das Ende des Befehls sind hier nur nachgestellt.
 */
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { cardTexts } from './texte'
import type { AccessId, Step } from './zustaende'

const props = defineProps<{
  access: AccessId
  phone?: boolean
  /** Trägt die Karte die eine Hauptaktion der Ansicht? */
  primary?: boolean
  onlySubscription?: boolean
  missing?: boolean
}>()
const step = defineModel<Step>({ required: true })
const t = cardTexts()
const words = computed(() => t.value.words)
const code = ref('')
const copied = ref(false)
const userCode = 'ABCD-1234'

const isClaude = computed(() => props.access === 'claude')
const waiting = computed(() => step.value === 'browser' || step.value === 'code')
/** Am Handy steht „Abbrechen“ unter der Hauptaktion. */
const cancelBelow = computed(() => props.phone && step.value === 'code')
const state = computed(() => (props.missing ? words.value.missing : t.value.states[step.value]))

let timer: ReturnType<typeof setTimeout> | undefined
watch(step, (now) => {
  clearTimeout(timer)
  code.value = ''
  copied.value = false
  // Nur nach einem Klick läuft die Zeit; ein Zustand aus dem Hash bleibt stehen.
  if (now === 'browser') timer = setTimeout(() => (step.value = 'signed-in'), 3000)
})
onBeforeUnmount(() => clearTimeout(timer))

/** Codex im Terminal meldet sich immer mit Link und Code an; am Handy gilt das auch für Claude. */
function begin(): void {
  step.value = props.access === 'codex-cli' || props.phone ? 'code' : 'browser'
}
function confirm(): void {
  if (code.value.trim()) step.value = 'signed-in'
}
</script>

<template>
  <section class="sign-in-card" :class="{ phone }" :aria-label="t.names[access]">
    <div class="line">
      <strong>{{ t.names[access] }}</strong>
      <span class="state" :class="{ waiting, failed: step === 'failed' }" role="status">{{ state }}</span>
      <span v-if="!missing" class="actions">
        <template v-if="step === 'signed-out'">
          <button v-if="isClaude && !onlySubscription" class="button quiet" type="button" @click="begin()">
            {{ words.console }}
          </button>
          <button class="button" :class="{ primary }" type="button" @click="begin()">{{ t.signInWith[access] }}</button>
        </template>
        <template v-else-if="waiting && !cancelBelow">
          <button v-if="isClaude && step === 'browser'" class="button quiet" type="button" @click="step = 'code'">
            {{ words.enterCode }}
          </button>
          <button class="button quiet" type="button" @click="step = 'failed'">{{ words.cancel }}</button>
        </template>
        <template v-else-if="step === 'failed'">
          <button v-if="isClaude && !phone" class="button quiet" type="button" @click="step = 'code'">
            {{ words.terminal }}
          </button>
          <button class="button" :class="{ primary }" type="button" @click="begin()">{{ words.again }}</button>
        </template>
        <button
          v-else-if="step === 'signed-in'"
          class="button quiet"
          type="button"
          @click="step = 'signed-out'"
        >
          {{ words.signOut }}
        </button>
      </span>
    </div>

    <template v-if="step === 'code' && !missing">
      <form v-if="isClaude && phone" class="transfer" @submit.prevent="confirm()">
        <button class="button" type="button">{{ words.openPage }}</button>
        <label>
          <span>{{ words.code }}</span>
          <input v-model="code" type="text" autocomplete="one-time-code" autocapitalize="off" spellcheck="false" />
        </label>
        <button class="button primary" type="submit" :disabled="!code.trim()">{{ words.confirm }}</button>
      </form>
      <!-- Steht für das echte `LoginTerminal`; der Wortlaut ist der von Claude Code 2.1.358. -->
      <form v-else-if="isClaude" class="terminal" @submit.prevent="confirm()">
        <span>Opening browser to sign in…</span>
        <span>If the browser didn't open, visit: https://claude.ai/oauth/authorize?…</span>
        <label>
          Paste code here if prompted &gt;
          <input v-model="code" type="text" autocomplete="off" spellcheck="false" />
        </label>
      </form>
      <div v-else class="transfer">
        <output :aria-label="words.code">{{ userCode }}</output>
        <button class="button" type="button" @click="copied = true">
          {{ copied ? words.copied : words.copyCode }}
        </button>
        <button class="button" :class="{ primary }" type="button" @click="step = 'browser'">
          {{ words.openPage }}
        </button>
      </div>
      <button v-if="cancelBelow" class="button quiet" type="button" @click="step = 'failed'">{{ words.cancel }}</button>
    </template>
  </section>
</template>

<style scoped>
.sign-in-card {
  display: grid;
  gap: 12px;
  min-width: 0;
  padding: 12px 14px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
}
.line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 14px;
  min-height: 34px;
}
.line strong {
  flex: 1 1 12em;
  font-weight: 500;
}
.state {
  color: var(--muted);
  font-size: var(--text-m);
}
.state.waiting {
  color: var(--amber);
}
.state.failed {
  color: var(--red);
}
.actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 6px;
}
.transfer {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: 10px;
}
.transfer label {
  display: grid;
  flex: 1 1 14em;
  gap: 4px;
  color: var(--muted);
  font-size: var(--text-s);
}
.transfer input {
  min-width: 0;
}
.transfer output {
  flex: 1 1 auto;
  align-self: center;
  font: 600 var(--text-page) / 1.4 var(--mono);
  letter-spacing: 0.08em;
}
.terminal {
  display: grid;
  gap: 4px;
  padding: 12px;
  font: var(--text-m) / 1.5 var(--mono);
  background: var(--base);
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
  overflow-wrap: anywhere;
}
.terminal label {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.terminal input {
  flex: 1 1 12em;
  min-width: 0;
  padding: 0;
  font: inherit;
  color: inherit;
  background: none;
  border: 0;
}
.phone .button,
.phone input {
  min-height: 44px;
}
.phone .line strong {
  flex-basis: 8em;
}
.phone .actions,
.phone .transfer {
  flex: 1 1 100%;
  flex-direction: column;
  align-items: stretch;
}
.phone .transfer label {
  flex: none;
}
.phone input {
  font-size: var(--text-l);
}
.phone .transfer output {
  text-align: center;
}
</style>
