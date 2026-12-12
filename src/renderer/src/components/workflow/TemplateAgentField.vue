<script setup lang="ts">
import { computed, onMounted, shallowRef, watch } from 'vue'
import { api } from '../../app/api'
import { useMessages } from '../../composables/use-i18n'
import type { ProviderTarget } from '../../../../shared/sessions/provider-offer'
import type { TemplateAgent } from '../../../../shared/workflow/template-agent'
import { sameTarget } from '../../../../shared/provider-settings'

const props = defineProps<{ value?: TemplateAgent | undefined }>()
const emit = defineEmits<{ change: [value: TemplateAgent | undefined] }>()
const t = useMessages()
const words = computed(() => t.value.providerSettings)
const list = shallowRef<ProviderTarget[]>([])
const models = shallowRef<{ id: string; efforts: string[] }[]>([])
const target = computed(() => (props.value && props.value.mode !== 'portable' ? props.value.target : undefined))
const config = computed(() => (props.value?.mode === 'configured' ? props.value : undefined))
const offered = computed(() => models.value.find((model) => model.id === config.value?.model))
const selection = computed({
  get() {
    if (!props.value) return ''
    if (props.value.mode === 'portable') return props.value.requires.join(',')
    return String(list.value.findIndex((item) => sameTarget(item, target.value!)))
  },
  set(next: string) {
    if (next === '') return emit('change', undefined)
    if (next === 'read-only' || next === 'native' || next === 'terminal')
      return emit('change', { mode: 'portable', requires: [next] })
    const chosen = list.value[Number(next)]
    if (chosen) emit('change', { mode: 'bound', target: { ...chosen } })
  }
})
onMounted(async () => {
  list.value = await api.providers.targets().catch(() => [])
})
watch(selection, () => {
  models.value = []
})
async function load() {
  const selected = target.value
  if (!selected) return
  const reply = await api.providers.offer({ ...selected }).catch(() => undefined)
  if (reply && 'value' in reply && selected === target.value) models.value = reply.value.options.models
}
function configure(model: string, effort: string | null = null) {
  const selected = target.value
  if (!selected) return
  if (!model) return emit('change', { mode: 'bound', target: { ...selected } })
  emit('change', {
    mode: 'configured',
    target: { ...selected },
    model,
    effort,
    profile: selected.kind === 'native' ? 'read-only' : 'default'
  })
}
</script>
<template>
  <details>
    <summary>{{ words.template }} · {{ value ? words[value.mode] : words.unset }}</summary>
    <label class="field">
      <span class="caption">{{ words.template }}</span>
      <select class="agent-target" v-model="selection">
        <option value="">{{ words.unset }}</option>
        <option value="terminal">{{ words.portable }} · {{ words.terminal }}</option>
        <option value="native">{{ words.portable }} · {{ words.native }}</option>
        <option value="read-only">{{ words.portable }} · {{ t.nativeOptions.profiles['read-only'] }}</option>
        <option v-for="(item, index) in list" :key="index" :value="String(index)">
          {{ item.instanceId }} · {{ words[item.kind] }}
        </option>
      </select>
    </label>
    <div v-if="target" class="configuration">
      <button type="button" class="button" @click="load">{{ t.nativeOptions.selection }}</button>
      <label v-if="models.length" class="field">
        <span class="caption">{{ t.nativeOptions.model }}</span>
        <select :value="config?.model ?? ''" @change="configure(($event.target as HTMLSelectElement).value)">
          <option value="">{{ words.bound }}</option>
          <option v-for="model in models" :key="model.id" :value="model.id">{{ model.id }}</option>
        </select>
      </label>
      <label v-if="offered" class="field">
        <span class="caption">{{ t.nativeOptions.effort }}</span>
        <select
          :value="config?.effort ?? ''"
          @change="configure(offered.id, ($event.target as HTMLSelectElement).value || null)"
        >
          <option value="">{{ t.sessionDialogs.newSession.standardShort }}</option>
          <option v-for="effort in offered.efforts" :key="effort">{{ effort }}</option>
        </select>
      </label>
      <small v-if="config">{{ config.model }} · {{ config.effort || t.sessionDialogs.newSession.standardShort }}</small>
    </div>
  </details>
</template>
<style scoped>
summary {
  cursor: pointer;
}
.field {
  margin-top: 8px;
}
.configuration {
  display: flex;
  align-items: end;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 8px;
}
</style>
