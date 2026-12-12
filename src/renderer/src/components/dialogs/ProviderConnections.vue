<script setup lang="ts">
import { computed, onBeforeUnmount } from 'vue'
import { useProviderSettingsStore } from '../../stores/provider-settings'
import { useStartupStore } from '../../stores/startup'
import { useMessages } from '../../composables/use-i18n'
import ProviderExecutable from './ProviderExecutable.vue'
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
const advice = computed(() => {
  if (store.connection && store.connection.state !== 'ready') return recovery(store.connection.reason)
  if (store.capabilities && store.capabilities !== 'ready') return recovery(store.capabilities)
  return undefined
})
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
  <ProviderExecutable v-if="store.supportsDirect" />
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
<style scoped src="./provider-connections.css"></style>
