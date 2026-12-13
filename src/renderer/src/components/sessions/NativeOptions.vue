<script setup lang="ts">
import { computed, ref } from 'vue'
import { ShieldCheck, ChevronDown, Folder, Gauge } from '@lucide/vue'
import type { NativeDraft } from '../../../../shared/contract/native'
import { permittedNativeProfiles, type NativeCapabilities } from '../../../../shared/sessions/native-provider'
import type { NativeSnapshot } from '../../../../shared/sessions/native-session'
import { useMessages } from '../../composables/use-i18n'
import NativeModel from './NativeModel.vue'
import NativeProfiles from './NativeProfiles.vue'
import { canApprove } from '../../sessions/native-options'
import ModalDialog from '../ui/ModalDialog.vue'

const props = defineProps<{ capabilities: NativeCapabilities; snapshot: NativeSnapshot; cwd?: string | undefined }>()
defineEmits<{ context: [] }>()
const options = defineModel<NativeDraft['options']>({ required: true })
const messages = useMessages()
const t = computed(() => messages.value.nativeOptions)
const dialog = ref<'selection' | 'access' | 'effort'>()
const active = computed(() => (props.snapshot.phase === 'active' ? props.snapshot.config : undefined))
const allowed = computed(() => canApprove(props.capabilities))
const profiles = computed(() =>
  allowed.value ? { ...t.value.profiles, approval: t.value.fileApproval } : t.value.profiles
)
const workspace = computed(() => permittedNativeProfiles(props.capabilities).includes('workspace'))
const accessChoices = computed(() => ({
  approval: !!active.value || !allowed.value,
  'read-only': !!active.value,
  workspace: !!active.value || !workspace.value
}))
const modelName = computed(() => [options.value.model, options.value.effort].filter(Boolean).join(' · '))
const folder = computed(() => props.cwd ?? active.value?.cwd ?? props.snapshot.lastRun?.config.cwd)
const folderName = computed(() => folder.value?.split(/[\\/]/).filter(Boolean).at(-1) ?? folder.value)
const hasEffort = computed(
  () => !!props.capabilities.models.find((item) => item.id === options.value.model)?.efforts.length
)
const profile = computed(() => active.value?.profile ?? options.value.profile)
const shellAvailable = computed(() => allowed.value && props.capabilities.features['command-approval'] === 'confirmed')
const showShell = computed(() => shellAvailable.value && profile.value === 'approval')
const shell = computed({
  get: () => (active.value ?? options.value).shell === true,
  set(enabled: boolean) {
    if (!showShell.value || props.snapshot.phase !== 'free') return
    const { shell: _shell, ...base } = options.value
    options.value = enabled ? { ...base, shell: true } : base
  }
})
const profileLabel = computed(() => (showShell.value && shell.value ? t.value.askFirst : profiles.value[profile.value]))
const accessHint = computed(() => {
  if (showShell.value) return undefined
  if (workspace.value) return t.value.workspaceHint
  return allowed.value ? t.value.fileApprovalHint : t.value.unavailable
})
function changeProfile(value: NativeDraft['options']['profile']) {
  if (props.snapshot.phase !== 'free' || accessChoices.value[value]) return
  const { shell: _shell, ...base } = options.value
  options.value = { ...base, profile: value }
}
</script>
<template>
  <div class="native-options">
    <button
      type="button"
      class="button quiet access"
      :aria-label="t.access + ' · ' + profileLabel"
      :title="t.access + ' · ' + profileLabel"
      aria-haspopup="dialog"
      @click="dialog = 'access'"
    >
      <ShieldCheck aria-hidden="true" /><span class="truncate">{{ profileLabel }}</span
      ><ChevronDown class="chevron" aria-hidden="true" />
    </button>
    <button
      v-if="folder"
      type="button"
      class="button quiet folder"
      :title="folder"
      :aria-label="t.cwd + ' · ' + folder"
      aria-haspopup="dialog"
      @click="$emit('context')"
    >
      <Folder aria-hidden="true" /><span class="truncate">{{ folderName }}</span>
    </button>
    <button
      type="button"
      class="button quiet selection"
      :aria-label="t.selection + ' · ' + modelName"
      :title="t.selection + ' · ' + modelName"
      aria-haspopup="dialog"
      @click="dialog = 'selection'"
    >
      <span class="truncate">{{ options.model }}</span><ChevronDown class="chevron" aria-hidden="true" />
    </button>
    <button
      v-if="hasEffort"
      type="button"
      class="button quiet effort"
      :title="t.effort"
      :aria-label="[t.effort, options.effort].filter(Boolean).join(' · ')"
      aria-haspopup="dialog"
      @click="dialog = 'effort'"
    >
      <Gauge aria-hidden="true" /><span class="truncate">{{ options.effort ?? t.effort }}</span
      ><ChevronDown class="chevron" aria-hidden="true" />
    </button>
    <ModalDialog
      v-if="dialog"
      class="modal-dialog form-dialog option-dialog"
      :aria-label="t[dialog]"
      return-focus
      @close="dialog = undefined"
    >
      <h1>{{ t[dialog] }}</h1>
      <template v-if="dialog !== 'access'">
        <NativeModel
          :pending="!!active"
          v-model="options"
          :capabilities="capabilities"
          :effort-only="dialog === 'effort'"
        />
      </template>
      <NativeProfiles
        v-else
        v-model="shell"
        :profile="profile"
        :profiles="profiles"
        :locked="snapshot.phase !== 'free'"
        :disabled="accessChoices"
        :hint="accessHint"
        :show-shell="showShell"
        @select="changeProfile"
      />
      <button class="button close" type="button" @click="dialog = undefined">{{ t.close }}</button>
    </ModalDialog>
  </div>
</template>
<style scoped>
.native-options {
  display: flex;
  flex: 1;
  align-items: center;
  min-width: 0;
  gap: 3px;
}
.native-options > .button {
  min-width: 0;
  gap: 4px;
  padding: 0 4px;
  font-size: var(--text-s);
  color: var(--composer-label);
  min-height: 26px;
}
.native-options > .folder {
  max-width: 28%;
  color: var(--muted);
}
.selection {
  margin-left: auto;
  max-width: 46%;
}
.native-options > .access,
.native-options > .effort {
  flex-shrink: 0;
}
@container (max-width:540px) {
  .native-options > .button {
    padding-inline: 4px;
  }
  .folder span {
    display: none;
  }
  .native-options > .folder {
    flex: none;
  }
}
@container (max-width:455px) {
  .native-options {
    gap: 1px;
  }
  .effort span,
  .effort .chevron,
  .access .chevron {
    display: none;
  }
  .native-options > .access {
    max-width: 48%;
  }
}
@container (max-width:355px) {
  .access span,
  .selection .chevron {
    display: none;
  }
  .native-options > .access {
    flex: none;
  }
}
.option-dialog[open] {
  width: min(380px, calc(100vw - 32px));
  display: grid;
  gap: 14px;
  padding: 20px;
}
h1 {
  margin: 0;
  overflow-wrap: anywhere;
  font-size: var(--text-l);
}

.close {
  justify-self: end;
}
</style>
