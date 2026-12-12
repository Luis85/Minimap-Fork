<script setup lang="ts">
import { computed, onMounted, ref, toRaw } from 'vue'
import { useProviderSettingsStore } from '../../stores/provider-settings'
import { providerSlots } from '../../../../shared/settings'
import { commandKeys } from '../../../../shared/commands'
import { keyLabel } from '../../../../shared/command-keys'
import { api } from '../../app/api'
import { useSettingsStore } from '../../stores/settings'
import { useMessages } from '../../composables/use-i18n'
import { sameTarget, targets, type SavePreferences } from '../../../../shared/provider-settings'
import type { ProviderTarget } from '../../../../shared/sessions/provider-offer'
import ModalDialog from '../ui/ModalDialog.vue'
import ProviderConnections from './ProviderConnections.vue'
import ProviderDiagnostics from './ProviderDiagnostics.vue'

const emit = defineEmits<{ close: [] }>()
const store = useProviderSettingsStore()
const settings = useSettingsStore()
const actions = ref({ ...settings.values.providerActions })
const t = useMessages()
const words = computed(() => t.value.providerSettings)
const draft = ref<SavePreferences>()
const problem = ref('')
const saving = ref(false)
const confirm = ref(false)
const instances = computed(() => [...new Set(store.choices.map((item) => item.instanceId))])
function name(id: string) {
  if (id === targets.chat.instanceId) return words.value.codex
  if (id === targets.background.instanceId) return words.value.claude
  return id
}
function label(target: ProviderTarget) {
  return name(target.instanceId) + ' · ' + words.value[target.kind]
}
const choices = computed(() => store.choices.filter((item) => draft.value?.direct || !sameTarget(item, targets.direct)))
onMounted(async () => {
  try {
    const value = await store.load()
    if (value) {
      const { file: _file, last: _last, ...input } = value
      draft.value = { ...structuredClone(input), confirm: false }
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
      emit('close')
    } else if (reason === 'confirm-disable') confirm.value = true
    else problem.value = reason === 'invalid-options' ? words.value.invalid : words.value.failed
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
    :busy="saving"
    @close="emit('close')"
  >
    <header class="dialog-heading"><h1 id="preference-title">{{ words.title }}</h1></header>
    <div class="content">
      <p v-if="problem" role="alert">{{ problem }}</p>
      <template v-if="draft">
        <p class="hint">{{ words.notice }}</p>
        <section>
          <h2>{{ words.defaults }}</h2>
          <div class="fields">
            <label class="field"
              ><span class="caption">{{ words.global }}</span>
              <select v-model="draft.primary">
                <option v-for="item in choices" :key="label(item)" :value="item">{{ label(item) }}</option>
              </select>
            </label>
            <label class="field"
              ><span class="caption">{{ words.folder }}</span>
              <select v-model="draft.folder">
                <option :value="null">{{ words.inherit }}</option>
                <option v-for="item in choices" :key="label(item)" :value="item">{{ label(item) }}</option>
              </select>
            </label>
          </div>
          <label><input v-model="draft.remember" type="checkbox" />{{ words.remember }}</label>
          <details>
            <summary>{{ words.shortcuts }}</summary>
            <label v-for="slot in providerSlots" :key="slot">
              <kbd>{{ keyLabel(commandKeys(api.host.id, slot)) }}</kbd>
              <select v-model="actions[slot]">
                <option :value="undefined">{{ words.unset }}</option>
                <option value="dialog">{{ t.sessionDialogs.newSession.title }}</option>
                <option value="settings">{{ words.title }}</option>
                <option v-for="item in choices" :key="label(item)" :value="item">{{ label(item) }}</option>
              </select>
            </label>
          </details>
        </section>
        <section>
          <h2>{{ words.installations }}</h2>
          <div class="instances">
            <label v-for="id in instances" :key="id"
              ><input type="checkbox" class="instance" :checked="!draft.disabled.includes(id)" @change="toggle(id)" />{{
                name(id)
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
<style scoped>
.preferences {
  width: min(630px, calc(100vw - 24px));
}
.content {
  padding: 0 18px;
  overflow: auto;
  max-height: calc(100vh - 200px);
}
section {
  display: grid;
  gap: 12px;
  padding: 15px 0;
  border-top: 1px solid var(--line);
}
h2 {
  font-size: inherit;
  margin: 0;
}
label,
.instances {
  display: flex;
  align-items: center;
  gap: 8px;
}
label.field {
  align-items: stretch;
}
.instances,
.actions {
  flex-wrap: wrap;
}
.instances {
  column-gap: 24px;
}
.fields {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(215px, 100%), 1fr));
  gap: 10px;
}
select {
  max-width: 100%;
  width: 100%;
}
.hint {
  color: var(--muted);
}
[role='alert'] {
  color: var(--red);
}
</style>
