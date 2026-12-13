<script setup lang="ts">
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useNativeStart } from '../../composables/use-native-start'
import type { TemplateAgent } from '../../../../shared/workflow/template-agent'
const props = defineProps<{
  initialFolder?: string | undefined
  instanceId: string
  requirement?: TemplateAgent | undefined
}>()
const t = useMessages()
const {
  words,
  claude,
  authenticated,
  ownsLogin,
  connection,
  models,
  model,
  coding,
  fileApproval,
  profile,
  folders,
  folder,
  status,
  locked,
  accepted,
  error,
  check,
  disconnect,
  start,
  canStart
} = useNativeStart(props.initialFolder, props.instanceId, props.requirement)
const locationChoices = computed(() =>
  folders.value.map(({ key, path, busy }) => ({ key, label: busy ? path + ' · ' + words.value.busy : path }))
)
const folderHint = computed(() => (folder.value ? undefined : 'missing-location'))
const accessAction = computed(() => {
  if (!claude && connection.value === 'sign-in-required')
    return { method: 'signIn' as const, label: words.value.signIn }
  if (ownsLogin.value) return { method: 'cancelSignIn' as const, label: words.value.cancel }
  if (connection.value && connection.value !== 'ready')
    return { method: 'connection' as const, label: words.value.retry }
  return undefined
})
const canDisconnect = computed(
  () => !claude && authenticated.value && (connection.value === 'ready' || connection.value === 'unavailable')
)
defineExpose({ start, canStart, locked, accepted, profile })
</script>
<template>
  <div class="agent-options">
    <div class="access">
      <div class="provider-summary">
        <span role="status" aria-atomic="true" :class="{ ready: connection === 'ready' }">{{ status }}</span>
      </div>
      <button
        v-if="accessAction"
        class="button"
        :class="{ 'sign-in': accessAction.method === 'signIn' }"
        type="button"
        :disabled="accessAction.method === 'connection' && locked"
        @click="check(accessAction.method)"
      >
        {{ accessAction.label }}
      </button>
      <button v-if="canDisconnect" class="button quiet sign-out" type="button" :disabled="locked" @click="disconnect">
        {{ t.nativeChat.nativeManagement.disconnect }}
      </button>
    </div>
    <small v-if="claude" class="claude-hint">{{ words.claude.billing }}</small>
    <template v-if="connection === 'ready'">
      <label class="field">
        <span class="caption">{{ words.model }}<template v-if="!fileApproval"> · {{ words.readOnly }}</template></span>
        <select v-model="model" :disabled="locked || requirement?.mode === 'configured'">
          <option v-for="id in models" :key="id" :value="id">{{ id }}</option>
        </select>
      </label>
      <label class="field">
        <span class="caption">{{ words.folder }}</span>
        <select v-model="folder" :disabled="locked" :aria-invalid="!folder" :aria-describedby="folderHint">
          <option v-if="!folder" disabled value="">{{ words.chooseFolder }}</option>
          <option v-for="item in locationChoices" :key="item.key" :value="item.key">{{ item.label }}</option>
        </select>
      </label>
      <label v-if="fileApproval" class="field coding-access">
        <span class="caption">{{ t.nativeOptions.access }}</span>
        <select v-model="profile" :disabled="locked" class="start-profile">
          <option value="read-only">{{ words.readOnly }}</option>
          <option value="approval">{{ t.nativeOptions.fileApproval }}</option>
          <option v-if="coding" value="coding">{{ t.nativeOptions.shellSummary }}</option>
        </select>
      </label>
      <small v-if="profile === 'coding'" class="coding-access">{{ t.nativeOptions.shellWarning }}</small>
      <p v-if="!folder" id="missing-location" role="alert">{{ words.missingFolder }}</p>
    </template>
    <p v-if="error" role="alert">{{ error }}</p>
  </div>
</template>
<style scoped>
.agent-options {
  display: grid;
  gap: 12px;
  min-width: 0;
}
.access {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.provider-summary {
  flex: 1 1 230px;
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 10px;
}
.claude-hint {
  color: var(--muted);
  font-size: var(--text-s);
  line-height: 1.5;
  grid-column: 1/-1;
}
[role='status'] {
  color: var(--muted);
  font-size: var(--text-m);
}
.ready {
  margin-left: auto;
}
[role='alert'] {
  color: var(--red);
  margin: 0;
}
select {
  max-width: 100%;
  width: 100%;
}
@media (min-width: 600px) {
  .agent-options {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    align-items: end;
  }
  .coding-access,
  .agent-options > [role='alert'],
  .access {
    grid-column: 1/-1;
  }
}
</style>
