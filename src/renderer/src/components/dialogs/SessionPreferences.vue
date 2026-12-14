<script setup lang="ts">
import { computed, onMounted, ref, toRaw } from 'vue'
import type { AgentProviderId } from '../../../../shared/agent-provider'
import { useProviderSettingsStore } from '../../stores/provider-settings'
import { useSettingsStore } from '../../stores/settings'
import { useMessages } from '../../composables/use-i18n'
import ProviderDefaults from './ProviderDefaults.vue'
import { providerName } from '../../sessions/session-identity'
import { targets, type SavePreferences } from '../../../../shared/provider-settings'
import type { ProviderTarget } from '../../../../shared/sessions/provider-offer'
import ModalDialog from '../ui/ModalDialog.vue'
import ProviderConnections from './ProviderConnections.vue'
import ProviderDiagnostics from './ProviderDiagnostics.vue'

const emit = defineEmits<{ close: [] }>()
const store = useProviderSettingsStore()
const settings = useSettingsStore()
const actions = ref({ ...settings.values.providerActions })
const defaultProvider = ref<AgentProviderId>(settings.values.defaultProvider)
const t = useMessages()
const words = computed(() => t.value.providerSettings)
const draft = ref<SavePreferences>()
const description = computed(() => {
  const target = draft.value?.folder ?? draft.value?.primary
  if (!target) return ''
  const labels = t.value.sessionDialogs.newSession.native
  if (target.kind === 'native')
    return target.instanceId === targets.claudeChat.instanceId ? labels.claude.billing : labels.nativeDescription
  return target.instanceId === targets.background.instanceId ? labels.terminalDescription : words.value.terminalLogin
})
const problem = ref('')
const saving = ref(false)
const confirm = ref(false)
const instances = computed(() => [...new Set(store.choices.map((item) => item.instanceId))])
onMounted(async () => {
  try {
    const value = await store.load()
    if (value) {
      const { file: _file, last: _last, ...input } = value
      const copy = structuredClone(input)
      if (copy.policy) {
        copy.policy.autonomous ??= true
        copy.policy.handoffs ??= true
      }
      draft.value = { ...copy, expected: input, confirm: false }
    } else problem.value = words.value.failed
  } catch {
    problem.value = words.value.failed
  }
})
function toggle(id: ProviderTarget['instanceId']) {
  const ids = draft.value?.disabled
  if (!ids) return
  if (ids.includes(id)) ids.splice(ids.indexOf(id), 1)
  else ids.push(id)
}
function manage() {
  const item = draft.value
  if (item) item.policy = item.policy ? null : { trusted: false, autonomous: false, handoffs: false, readOnly: true }
}
async function save(confirmed = false) {
  if (!draft.value || saving.value) return
  const input = toRaw(draft.value)
  const previous = store.current
  if (
    !confirmed &&
    previous &&
    (input.disabled.some((id) => !previous.disabled.includes(id)) || (previous.direct && !input.direct))
  ) {
    confirm.value = true
    return
  }
  saving.value = true
  try {
    const reason = await store.save({ ...input, confirm: confirmed })
    if (!reason) {
      settings.set('providerActions', toRaw(actions.value))
      settings.set('defaultProvider', defaultProvider.value)
      emit('close')
    } else if (reason === 'confirm-disable') confirm.value = true
    else {
      confirm.value = false
      problem.value =
        reason === 'stale' ? words.value.stale : reason === 'invalid-options' ? words.value.invalid : words.value.failed
    }
  } catch {
    problem.value = words.value.failed
  } finally {
    saving.value = false
  }
}
</script>
<template>
  <ModalDialog
    class="modal-dialog form-dialog preferences"
    aria-labelledby="preference-title"
    return-focus
    :busy="saving"
    @close="emit('close')"
  >
    <header class="dialog-heading"><h1 id="preference-title">{{ words.title }}</h1></header>
    <div class="content">
      <p v-if="problem" role="alert">{{ problem }}</p>
      <template v-if="draft">
        <p class="hint">{{ words.notice }}</p>
        <section>
          <h2>{{ words.defaultProvider }}</h2>
          <label class="field">
            <span class="caption">{{ words.defaultProvider }}</span>
            <select v-model="defaultProvider" class="default-provider">
              <option value="claude">{{ words.claudeShort }}</option>
              <option value="gemini">{{ words.gemini }}</option>
            </select>
          </label>
          <small class="hint">{{ words.defaultProviderHint }}</small>
        </section>
        <ProviderDefaults v-model="draft" v-model:actions="actions" />
        <small role="status">{{ description }}</small>
        <section>
          <h2>{{ words.installations }}</h2>
          <div class="instances">
            <label v-for="id in instances" :key="id"
              ><input type="checkbox" class="instance" :checked="!draft.disabled.includes(id)" @change="toggle(id)" />{{
                providerName(id, words)
              }}
              · {{ draft.disabled.includes(id) ? words.inactive : words.active }}</label
            >
          </div>
          <label v-if="store.supportsDirect"><input v-model="draft.direct" type="checkbox" />{{ words.direct }}</label>
          <ProviderConnections />
          <ProviderDiagnostics />
        </section>
        <section>
          <h2>{{ words.trust }}</h2>
          <label><input type="checkbox" :checked="!!draft.policy" @change="manage" />{{ words.managed }}</label>
          <div v-if="draft.policy" class="fields">
            <label><input v-model="draft.policy.trusted" type="checkbox" />{{ words.trusted }}</label>
            <label><input v-model="draft.policy.readOnly" type="checkbox" />{{ words.readOnly }}</label>
            <label><input v-model="draft.policy.autonomous" type="checkbox" />{{ words.automation }}</label>
            <label><input v-model="draft.policy.handoffs" type="checkbox" />{{ words.handoffs }}</label>
          </div>
        </section>
      </template>
      <p v-else-if="!problem" role="status">{{ words.waiting }}</p>
    </div>
    <div class="actions">
      <template v-if="confirm">
        <span role="alert">{{ words.confirmation }}</span>
        <button class="button quiet" type="button" @click="confirm = false">{{ t.sessionDialogs.cancel }}</button>
        <button class="button primary" type="button" :disabled="saving" @click="save(true)">{{ words.confirm }}</button>
      </template>
      <template v-else>
        <button class="button quiet skip" type="button" :disabled="saving" @click="emit('close')">
          {{ words.skip }}
        </button>
        <button class="button primary save" type="button" :disabled="saving || !draft" @click="save()">
          {{ t.sessionDialogs.newSession.native.save }}
        </button>
      </template>
    </div>
  </ModalDialog>
</template>
<style scoped src="./provider-preferences.css"></style>
