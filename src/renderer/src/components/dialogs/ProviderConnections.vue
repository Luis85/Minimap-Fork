<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useProviderSettingsStore } from '../../stores/provider-settings'
import { useStartupStore } from '../../stores/startup'
import { useMessages } from '../../composables/use-i18n'
import { recovery } from '../../sessions/provider-diagnostics'

const store = useProviderSettingsStore()
const startup = useStartupStore()
const t = useMessages()
const words = computed(() => t.value.providerSettings)
const native = computed(() => t.value.sessionDialogs.newSession.native)
const status = computed(() => {
  const state = store.connection?.state
  if (store.login) return native.value.signingIn
  if (!state) return words.value.idle
  if (state === 'sign-in-required') return native.value.login
  if (state === 'signing-in') return native.value.signingIn
  if (state === 'unavailable' && store.connection?.state === 'unavailable' && store.connection.reason === 'busy')
    return native.value.busy
  return native.value[state]
})
const checking = ref(false)
const pathResult = ref('')
const advice = computed(() => {
  if (store.connection && store.connection.state !== 'ready') return recovery(store.connection.reason)
  if (store.capabilities && store.capabilities !== 'ready') return recovery(store.capabilities)
  return undefined
})
async function path(action: 'test' | 'choose' | 'reset') {
  checking.value = true
  pathResult.value = ''
  try {
    const result = await store.executable(action)
    if ('value' in result) pathResult.value = result.value ? words.value.installed + ' · ' + result.value : ''
    else if (result.reason !== 'canceled')
      pathResult.value = result.reason === 'incompatible' ? words.value.incompatible : words.value.missing
  } catch {
    pathResult.value = words.value.failed
  } finally {
    checking.value = false
  }
}
onBeforeUnmount(() => {
  if (store.login) void store.access('cancelSignIn')
})
</script>
<template>
  <details>
    <summary>
      {{ words.background }} ·
      {{ startup.checking ? words.waiting : startup.problem ? words.missing : words.installed }}
    </summary>
    <div class="stack">
      <code v-if="startup.problem">{{ startup.problem.fix.command || words.claudeInstall }}</code>
      <div>
        <button class="button" type="button" :disabled="startup.checking" @click="startup.recheck()">
          {{ words.check }}
        </button>
      </div>
    </div>
  </details>
  <details v-if="store.supportsDirect" open>
    <summary>{{ words.program }}</summary>
    <div class="stack">
      <span>{{ store.current?.file || words.automatic }}</span>
      <div class="row">
        <button class="button test-path" type="button" :disabled="checking" @click="path('test')">
          {{ words.test }}
        </button>
        <button class="button" type="button" :disabled="checking" @click="path('choose')">{{ words.choose }}</button>
        <button class="button quiet" type="button" :disabled="checking || !store.current?.file" @click="path('reset')">
          {{ words.reset }}
        </button>
      </div>
      <span v-if="checking || pathResult" role="status">{{ checking ? words.waiting : pathResult }}</span>
      <small>{{ words.pathNote }}</small>
      <details>
        <summary>{{ words.install }}</summary>
        <code>{{ words.codexInstall }}</code>
        <p>{{ words.terminalLogin }}</p>
        <code>{{ words.codexLogin }}</code>
      </details>
    </div>
  </details>
  <details open>
    <summary>{{ words.chat }}</summary>
    <div class="stack">
      <span role="status"
        >{{ status }}<template v-if="store.version"> · {{ words.version }} {{ store.version }}</template></span
      >
      <small v-if="advice && !store.login">{{ words[advice] }}</small>
      <div class="row">
        <button v-if="store.login" class="button" type="button" @click="store.access('cancelSignIn')">
          {{ native.cancel }}
        </button>
        <template v-else>
          <button class="button" type="button" @click="store.access('connection')">{{ words.access }}</button>
          <button
            v-if="store.connection?.state === 'ready'"
            class="button quiet"
            type="button"
            @click="store.access('signOut')"
          >
            {{ words.signOut }}
          </button>
          <button
            v-if="store.connection?.state === 'sign-in-required'"
            class="button"
            type="button"
            @click="store.access('signIn')"
          >
            {{ native.signIn }}
          </button>
        </template>
      </div>
    </div>
  </details>
</template>
<style scoped>
summary {
  cursor: pointer;
  line-height: 1.55;
}
.stack {
  display: grid;
  gap: 8px;
  padding: 8px 0 2px 17px;
  overflow-wrap: anywhere;
}
.row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
small,
[role='status'] {
  color: var(--muted);
  font-size: var(--text-s);
}
code {
  display: block;
  user-select: text;
  padding: 6px 0;
}
</style>
