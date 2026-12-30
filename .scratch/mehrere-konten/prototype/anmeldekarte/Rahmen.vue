<script setup lang="ts">
/**
 * Der Rahmen des Clickdummys mehrere-konten/25: zeigt dieselbe Anmeldekarte dort, wo man sie in der App trifft. Die Orte
 * sind nur angedeutet; geprüft wird die Karte, nicht das Fenster darum.
 */
import { computed, ref, watch } from 'vue'
import { useClickdummy } from '@clickdummy/kit'
import SignInCard from './SignInCard.vue'
import { cardTexts } from './texte'
import { sceneOf, type AccessId, type Scene } from './zustaende'

const { state, isOn } = useClickdummy()
const t = cardTexts()
const words = computed(() => t.value.words)
const steps = ref<Scene['steps']>({})
const sent = ref(false)
/** Neue Karten je Zustand, damit keine Zeit aus dem vorigen weiterläuft. */
const run = ref(0)

const scene = computed(() => sceneOf(state.value))
const ids = computed(() => Object.keys(scene.value.steps) as AccessId[])
const conversation = computed(() => scene.value.place === 'chat' || scene.value.place === 'phone')
const ready = computed(() => ids.value.every((id) => steps.value[id] === 'signed-in'))

watch(
  scene,
  (now) => {
    steps.value = { ...now.steps }
    sent.value = false
    run.value++
  },
  { immediate: true }
)
</script>

<template>
  <main class="place" :class="`at-${scene.place}`">
    <h1 v-if="scene.place === 'settings'">{{ words.accounts }}</h1>
    <h1 v-else-if="scene.place === 'start'">{{ words.newSession }}</h1>

    <div v-if="conversation" class="message">
      <p>{{ words.message }}</p>
      <small role="status">{{ sent ? words.sent : words.notSent }}</small>
    </div>
    <h2 v-if="conversation && !ready">{{ words.expired }}</h2>

    <SignInCard
      v-for="id in ids"
      :key="`${run}-${id}`"
      :model-value="steps[id] ?? 'signed-out'"
      :access="id"
      :phone="scene.place === 'phone'"
      :primary="scene.place !== 'settings'"
      :only-subscription="isOn('nur-abo')"
      :missing="id === 'claude' && isOn('cli-fehlt')"
      @update:model-value="steps[id] = $event"
    />

    <template v-if="scene.place === 'start'">
      <textarea rows="4" :aria-label="words.newSession" :value="words.prompt"></textarea>
      <div class="footer">
        <button class="button" :class="{ primary: ready }" type="button" :disabled="!ready">{{ words.start }}</button>
      </div>
    </template>
    <div v-if="conversation && ready && !sent" class="footer">
      <button class="button primary" type="button" @click="sent = true">{{ words.resend }}</button>
    </div>
  </main>
</template>

<style scoped>
.place {
  display: grid;
  align-content: start;
  gap: 12px;
  box-sizing: border-box;
  width: min(100%, 760px);
  margin: 0 auto;
  padding: 32px 20px;
}
h1 {
  margin: 0 0 8px;
  font-size: var(--text-page);
  font-weight: 600;
}
h2 {
  margin: 8px 0 0;
  font-size: var(--text-base);
  font-weight: 500;
}
.at-start {
  width: min(100%, 620px);
}
.at-phone {
  width: min(100%, 390px);
  padding: 20px 16px;
}
.message {
  display: grid;
  justify-self: end;
  gap: 4px;
  max-width: 85%;
}
.message p {
  margin: 0;
  padding: 10px 14px;
  background: var(--selected);
  border-radius: var(--radius-l);
}
.message small {
  color: var(--muted);
  font-size: var(--text-s);
  text-align: end;
}
.footer {
  display: flex;
  justify-content: flex-end;
}
.at-phone .footer .button {
  flex: 1;
  min-height: 44px;
}
</style>
