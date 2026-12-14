<script setup lang="ts">
import { AGENT_PROVIDER_IDS, type AgentProviderId, type ProviderCheckState } from '../../../../shared/agent-provider'
import { targets } from '../../../../shared/provider-settings'
import type { NativeConnection } from '../../../../shared/sessions/native-provider'
import { api } from '../../app/api'
import { computed, onBeforeUnmount, shallowRef, ref } from 'vue'
import { useProviderSettingsStore } from '../../stores/provider-settings'
import { useStartupStore } from '../../stores/startup'
import { useMessages } from '../../composables/use-i18n'
import ProviderExecutable from './ProviderExecutable.vue'
import { recovery, failureHint } from '../../sessions/provider-diagnostics'

const store = useProviderSettingsStore()
const startup = useStartupStore()
const t = useMessages()
const words = computed(() => t.value.providerSettings)
const native = computed(() => t.value.sessionDialogs.newSession.native)
const cliCommands: Record<AgentProviderId, string> = { claude: 'claude', gemini: 'agy' }
const cliRows = computed(() =>
  AGENT_PROVIDER_IDS.map((id) => {
    const entry = startup.providers.find((item) => item.id === id)
    const state: ProviderCheckState | undefined =
      entry?.state ?? startup.providerState(id) ?? (startup.checking ? 'checking' : undefined)
    const label = id === 'claude' ? words.value.claude : words.value.gemini
    const stateLabel = state ? t.value.sessionDialogs.newSession.providerStates[state] : words.value.idle
    const hint =
      state === 'signed-out' || state === 'unavailable'
        ? t.value.sessionDialogs.newSession.providerHints[id][state]
        : undefined
    const command =
      id === 'gemini' && state === 'signed-out'
        ? words.value.agyLogin
        : id === 'claude' && startup.problem
          ? startup.problem.fix.command || words.value.claudeInstall
          : undefined
    return { id, label, cli: cliCommands[id], state, stateLabel, version: entry?.version, hint, command }
  })
)
const claude = shallowRef<NativeConnection>()
const checking = ref(false)
const claudeStatus = computed(() => {
  const result = claude.value
  if (checking.value) return words.value.waiting
  if (!result) return words.value.idle
  if (result.state === 'ready') return native.value.claude.ready
  return failureHint(t.value, targets.claudeChat.instanceId, result.reason) ?? words.value[recovery(result.reason)]
})
async function inspectClaude() {
  if (checking.value) return
  checking.value = true
  try {
    claude.value = await api.native.connection(targets.claudeChat.instanceId)
  } catch {
    claude.value = { state: 'unavailable', subscription: false, reason: 'unavailable' }
  } finally {
    checking.value = false
  }
}
const status = computed(() => {
  const state = store.connection
  if (store.login) return native.value.signingIn
  if (!state) return words.value.idle
  if (state.state === 'unavailable' && state.reason === 'busy') return native.value.busy
  const labels = { ...native.value, 'sign-in-required': native.value.login, 'signing-in': native.value.signingIn }
  return labels[state.state]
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
  <details class="cli-status" open>
    <summary>{{ words.cliOverview }}</summary>
    <div class="stack">
      <ul class="cli-list">
        <li v-for="row in cliRows" :key="row.id" class="cli-item" :data-provider="row.id">
          <div class="cli-line">
            <span class="cli-name">{{ row.label }} <code class="cli-cmd">{{ row.cli }}</code></span>
            <span class="cli-state"
              >{{ row.stateLabel
              }}<template v-if="row.version"> · {{ words.version }} {{ row.version }}</template></span
            >
          </div>
          <small v-if="row.hint" class="cli-hint">{{ row.hint }}</small>
          <code v-if="row.command">{{ row.command }}</code>
        </li>
      </ul>
      <div>
        <button class="button cli-recheck" type="button" :disabled="startup.checking" @click="startup.recheck()">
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
  <details class="claude-chat">
    <summary>{{ words.claudeChat }}</summary>
    <div class="stack">
      <span role="status">{{ claudeStatus }}</span>
      <div>
        <button class="button" type="button" :disabled="checking" @click="inspectClaude">{{ words.access }}</button>
      </div>
    </div>
  </details>
</template>
<style scoped src="./provider-connections.css"></style>
