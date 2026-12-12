<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, onMounted, onBeforeUnmount, watch } from 'vue'
import { profilePresets, presetRights, type ProfilePreset } from '../../../../shared/agent-inbox/profile-presets'
import type { InboxProfilePreview, InboxProfileWrite } from '../../../../shared/agent-inbox/profile-edit'
import type { InboxGrant } from '../../../../shared/agent-inbox/access'
import { useInboxViewStore } from '../../stores/inbox-view'
import type { InboxDiagnostic } from '../../../../shared/agent-inbox/model'
import { inboxProfileDir, inboxProfileFile, inboxProfileId } from '../../../../shared/agent-inbox/profile-edit'
import { mergeTemplates } from '../../../../shared/workflow/templates'
import {
  agentMark,
  editableProfile,
  profileProblem,
  profileTargets,
  type ProfileDialog
} from '../../agent-inbox/profiles'
import { useMessages } from '../../composables/use-i18n'
import { useOpenFile } from '../../composables/use-open-file'
import { useInboxStore } from '../../stores/inbox'
import { useWorkflowTemplatesStore } from '../../stores/workflow-templates'
import AppIcon from '../ui/AppIcon.vue'
import ModalDialog from '../ui/ModalDialog.vue'
import InboxProfileFields from './InboxProfileFields.vue'
import InboxProfileList from './InboxProfileList.vue'

const props = defineProps<{ initial: 'list' | 'new'; editId?: string | undefined; grant?: InboxGrant | undefined }>()
const emit = defineEmits<{ close: [] }>()

const t = useMessages()
const inbox = useInboxStore()
const templatesStore = useWorkflowTemplatesStore()
const openFile = useOpenFile()
const dialog = ref<ProfileDialog>({ kind: props.initial })
const busy = ref(false)
const error = ref<InboxDiagnostic['reason']>()
const fields = ref(editableProfile())
const form = useTemplateRef('form')
const memory = useInboxViewStore()
const prep = ref(props.initial === 'new' && !props.grant)
const preset = ref<ProfilePreset | ''>('')
const mark = ref(agentMark('', false))
const preview = ref<Extract<InboxProfilePreview, { ok: true }>>()
const review = ref(false)
const requested = props.grant?.requested
if (requested) {
  fields.value = {
    ...editableProfile(),
    name: requested.name,
    provider: 'mailbox',
    activation: 'disabled',
    capabilities: requested.capabilities ?? [],
    allowedTargets: ['human:owner']
  }
  mark.value = agentMark(requested.actor.slice(6), true)
}
const canContinue = computed(() => !!fields.value.name.trim() || !!preset.value)
const external = computed(() => fields.value.provider === 'mailbox')
function prepare() {
  const name = fields.value.name.trim()
  const role = preset.value
  if (!name && !role) return
  if (role) {
    const [label, prompt] = t.value.inboxProfile.presets[role]
    fields.value.name = name || label || role
    fields.value.description = label ?? ''
    fields.value.body = prompt ?? ''
    fields.value.capabilities = [...profilePresets[role]]
    fields.value.capabilityProfile = presetRights(role)
  }
  if (external.value) {
    fields.value.activation = 'disabled'
    fields.value.capabilityProfile = 'read-only'
    fields.value.body = ''
  }
  mark.value = agentMark(inboxProfileId(fields.value.name), external.value)
  prep.value = false
  void focusName()
}
function cancel() {
  if (review.value) {
    review.value = false
    return
  }
  if (props.initial === 'new' || props.editId) emit('close')
  else showList()
}
function command(): InboxProfileWrite | undefined {
  const active = dialog.value
  if (active.kind === 'list' || !fields.value.name.trim()) return
  return { ...active, ...(requested ? { id: requested.actor.slice(6) } : {}), fields: { ...fields.value } }
}
let revision = 0
watch(
  fields,
  () => {
    revision++
    preview.value = undefined
    review.value = false
  },
  { deep: true, flush: 'sync' }
)
const previewOpen = ref(false)
let refresh: ReturnType<typeof setTimeout> | undefined
onBeforeUnmount(() => clearTimeout(refresh))
watch(
  fields,
  () => {
    if (!previewOpen.value) return
    clearTimeout(refresh)
    refresh = setTimeout(() => void showPreview(), 200)
  },
  { deep: true }
)
function togglePreview(event: Event) {
  if (!(event.target instanceof HTMLDetailsElement)) return
  previewOpen.value = event.target.open
  if (previewOpen.value) void showPreview()
}
async function showPreview() {
  const value = command()
  if (!value) return
  const version = ++revision
  const result = await inbox.previewProfile(value)
  if (version !== revision) return
  if ('reason' in result) {
    error.value = result.reason
    return
  }
  error.value = undefined
  preview.value = result
}

const id = computed(() => (dialog.value.kind === 'edit' ? dialog.value.id : undefined))
const shownId = computed(
  () =>
    requested?.actor.slice(6) ??
    id.value ??
    (fields.value.name.trim() ? inboxProfileId(fields.value.name) : t.value.inboxProfile.newId)
)
const diagnostics = computed(() => inbox.snapshot.diagnostics.filter(({ kind }) => kind === 'profile'))
const total = computed(() => inbox.profiles.length + diagnostics.value.length)
const targets = computed(() => profileTargets(id.value, fields.value, inbox.profiles, t.value.inbox.owner))
const templates = computed(() => mergeTemplates(templatesStore.builtinTemplates, templatesStore.templates))

onMounted(() => {
  if (props.editId) void editProfile(props.editId)
})

function showList(): void {
  dialog.value = { kind: 'list' }
  error.value = undefined
}

async function focusName(): Promise<void> {
  await nextTick()
  form.value?.querySelector<HTMLElement>('input[autofocus]')?.focus()
}

function newProfile(): void {
  fields.value = editableProfile()
  error.value = undefined
  prep.value = true
  preset.value = ''
  dialog.value = { kind: 'new' }
  void focusName()
}

async function editProfile(profileId: string): Promise<void> {
  if (busy.value) return
  busy.value = true
  error.value = undefined
  const loaded = await inbox.openProfile(profileId)
  busy.value = false
  if ('reason' in loaded) {
    error.value = loaded.reason
    return
  }
  fields.value = editableProfile(loaded.profile, profileId)
  prep.value = false
  mark.value = {
    ...(memory.preferences.marks?.[profileId] ?? agentMark(profileId, loaded.profile?.provider === 'mailbox'))
  }
  dialog.value = { kind: 'edit', id: profileId, version: loaded.version }
  await focusName()
}

async function save(): Promise<void> {
  if (prep.value) {
    prepare()
    return
  }
  const input = command()
  if (!input || busy.value) return
  clearTimeout(refresh)
  busy.value = true
  error.value = undefined
  if (!review.value) {
    await showPreview()
    if (!preview.value) {
      busy.value = false
      return
    }
    if (preview.value.approval) {
      busy.value = false
      review.value = true
      return
    }
  }
  const approval = preview.value?.approval
  const saved = await inbox.saveProfile(approval ? { ...input, approval } : input)
  busy.value = false
  if ('reason' in saved) {
    error.value = saved.reason
    review.value = false
    return
  }
  memory.configure({ marks: { ...memory.preferences.marks, [saved.id]: { ...mark.value } } })
  if (props.editId || props.initial === 'new') emit('close')
  else showList()
}

function editFile(): void {
  const path = id.value && inboxProfileFile(id.value)
  if (!path) return
  emit('close')
  void openFile(path)
}
</script>

<template>
  <ModalDialog
    class="modal-dialog form-dialog profile-dialog"
    :class="{ narrow: prep, wide: dialog.kind === 'list' }"
    aria-labelledby="inbox-profile-title"
    :busy="busy"
    return-focus
    @close="emit('close')"
  >
    <form ref="form" class="profile-form" @submit.prevent="save">
      <header class="dialog-heading">
        <div>
          <h1 id="inbox-profile-title" class="profile-title">
            {{ dialog.kind === 'list' ? t.inbox.agents : dialog.kind === 'new' ? t.inbox.newAgent : fields.name }}
          </h1>
          <p v-if="dialog.kind === 'list'" class="subtitle">
            {{ t.inboxProfile.countIn(total) }} <span class="path">{{ inboxProfileDir }}/</span>
          </p>
          <p v-else-if="!prep" class="subtitle path">{{ inboxProfileFile(shownId) }}</p>
        </div>
        <button
          class="button quiet close"
          type="button"
          :aria-label="t.inboxProfile.close"
          :disabled="busy"
          @click="emit('close')"
        >
          <AppIcon name="close" />
        </button>
      </header>
      <div class="body">
        <InboxProfileList
          v-if="dialog.kind === 'list'"
          :profiles="inbox.profiles"
          :diagnostics="diagnostics"
          :busy="busy"
          @edit="editProfile"
        />
        <div v-else-if="prep" class="preset">
          <label
            >{{ t.inboxProfile.name
            }}<input name="agent-name" type="text" v-model="fields.name" maxlength="1000" autofocus
          /></label>
          <label
            >{{ t.inboxProfile.template
            }}<select name="agent-preset" v-model="preset">
              <option value="">{{ t.inboxProfile.none }}</option>
              <option v-for="(_, key) in profilePresets" :key="key" :value="key">
                {{ t.inboxProfile.presets[key][0] }}
              </option>
            </select></label
          >
          <label
            >{{ t.inboxProfile.provider
            }}<select name="agent-provider" v-model="fields.provider">
              <option value="claude-code">{{ t.inboxProfile.claude }}</option>
              <option value="mailbox">{{ t.inboxProfile.external }}</option>
            </select></label
          >
          <label v-if="!external"
            >{{ t.inboxProfile.activation
            }}<select name="agent-activation" v-model="fields.activation">
              <option v-for="key in ['manual', 'addressed', 'disabled'] as const" :key="key" :value="key">
                {{ t.inbox.involvement[key] }}
              </option>
            </select></label
          >
          <p v-else>{{ t.inboxProfile.mailbox }}</p>
        </div>
        <template v-else-if="review">
          <strong>{{ t.inboxProfile.rightsTitle }}</strong>
          <p>
            {{ t.inboxProfile.capabilities[fields.capabilityProfile] }} · {{ t.inbox.involvement[fields.activation] }}
          </p>
          <p>{{ t.inboxProfile.targets }} · {{ fields.allowedTargets.join(', ') }}</p>
        </template>
        <template v-else>
          <InboxProfileFields
            v-model="fields"
            v-model:mark="mark"
            :id="shownId"
            :targets="targets"
            :templates="templates"
          />
          <details @toggle="togglePreview">
            <summary>{{ t.inboxProfile.preview }}</summary>
            <pre v-if="preview">{{ preview.markdown }}</pre>
          </details>
        </template>
        <p v-if="error" class="error" role="alert">{{ profileProblem(error, t) }}</p>
      </div>
      <footer v-if="dialog.kind === 'list'" class="actions">
        <button class="button left" type="button" :disabled="busy" @click="newProfile">
          <AppIcon name="plus" />{{ t.inbox.newAgent }}
        </button>
        <button class="button" type="button" :disabled="busy" @click="emit('close')">{{ t.inboxProfile.close }}</button>
      </footer>
      <footer v-else class="actions">
        <button v-if="id && !review" class="button quiet left" type="button" :disabled="busy" @click="editFile">
          <AppIcon name="file" />{{ t.inboxProfile.openFile }}
        </button>
        <button class="button" type="button" :disabled="busy" @click="cancel">{{ t.inboxProfile.cancel }}</button>
        <button class="button primary" type="submit" :disabled="busy || !canContinue">
          {{ prep ? t.inboxProfile.continue : review ? t.inboxProfile.allow : t.inboxProfile.save }}
        </button>
      </footer>
    </form>
  </ModalDialog>
</template>

<style scoped>
.profile-dialog {
  width: min(580px, calc(100vw - 24px));
  overflow: hidden;
}

.profile-dialog.wide {
  width: min(760px, calc(100vw - 24px));
}

.profile-form {
  display: flex;
  flex-direction: column;
  max-height: calc(100vh - 34px);
}

.profile-title,
.path {
  overflow-wrap: anywhere;
}

.subtitle {
  margin: 4px 0 0;
  color: var(--muted);
  font-size: var(--text-s);
}

.body {
  display: grid;
  gap: 12px;
  min-height: 0;
  overflow: auto;
  padding: 12px 16px;
  overscroll-behavior: contain;
}

.left {
  margin-inline-end: auto;
}
.profile-dialog.narrow {
  width: min(480px, calc(100vw - 24px));
}
.preset,
.preset label {
  display: grid;
  gap: 8px;
  min-width: 0;
}
.preset {
  gap: 16px;
}
.preset label {
  color: var(--muted);
  font-size: var(--text-m);
}
.preset input,
.preset select {
  width: 100%;
  min-height: 36px;
  color: var(--text);
  background: var(--inset);
  padding: 8px 10px;
  border: 1px solid var(--field-line);
  border-radius: var(--radius-m);
}
summary {
  font-weight: 600;
  cursor: pointer;
}
pre {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  user-select: text;
  background: var(--inset);
  padding: 12px;
  font-size: var(--text-s);
}
</style>
