<script setup lang="ts">
/** Koppeln mit dem Einmalcode vom Rechner; mit dem QR-Code geht es von selbst. */
import { ref } from 'vue'
import { useConnection } from '../composables/use-connection'
import { useRemoteText } from '../composables/use-remote-text'

const PRODUCT = 'Minimap'
const t = useRemoteText()
const { pair, pairing, problem } = useConnection()
const code = ref('')

function submit(): void {
  const entered = code.value.trim().toLowerCase()
  code.value = ''
  if (entered) void pair(entered)
}
</script>

<template>
  <main>
    <h1>{{ PRODUCT }} · {{ t.title }}</h1>
    <form @submit.prevent="submit">
      <label for="code">{{ t.code }}</label>
      <input id="code" v-model="code" type="password" maxlength="32" autocomplete="off" required :disabled="pairing" />
      <button class="button primary" :disabled="pairing">{{ pairing ? t.busy : t.connect }}</button>
      <p v-if="problem" role="alert">{{ t[problem] }}</p>
    </form>
  </main>
</template>

<style scoped>
main {
  box-sizing: border-box;
  width: min(100%, 420px);
  margin: auto;
  padding: 16px;
}

h1 {
  margin: 0 0 24px;
  font-size: var(--text-page);
  font-weight: 700;
  line-height: 1.25;
}

form {
  display: grid;
  gap: 10px;
}

p {
  margin: 0;
  color: var(--red);
}
</style>
