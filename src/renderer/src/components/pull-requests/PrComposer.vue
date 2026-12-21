<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from 'vue'
import type { PullRequest } from '../../../../shared/pull-requests'
import { targets } from '../../../../shared/provider-settings'
import { api } from '../../app/api'
import { useMessages } from '../../composables/use-i18n'
import { useEnvironmentStore } from '../../stores/environment'
import { usePrDraftsStore } from '../../stores/pr-drafts'
import { useProviderSettingsStore } from '../../stores/provider-settings'
import { useWorkContextsStore } from '../../stores/work-contexts'
import { canApprove } from '../../sessions/native-options'
import { draftTarget } from '../../sessions/sidebar-chat'
import { draftBranch, draftTitle, fillPrPrompt, suggestedBase } from '../../work-contexts/pr-draft'

const props = defineProps<{
  pr?: PullRequest | undefined
  contextId?: string | undefined
  prompt?: string | undefined
  planning?: boolean
  newContext?: boolean
  inline?: boolean
}>()
const emit = defineEmits<{ cancel: []; created: [id: string]; started: [contextId: string] }>()
const messages = useMessages()
const words = computed(() => messages.value.workContexts.prDraft)
const drafts = usePrDraftsStore()
const contexts = useWorkContextsStore()
const environment = useEnvironmentStore()
const providers = useProviderSettingsStore()
const selected = ref('')
const context = computed(() => props.pr?.contextId ?? props.contextId ?? selected.value)
const creating = computed(() => !props.pr && !props.planning)
const key = computed(() => (props.pr ? 'pr:' + props.pr.id : (props.planning ? 'plan:' : 'new:') + context.value))
const draft = computed(() =>
  drafts.get(key.value, draftTarget(providers.preferred, providers.current?.disabled ?? []).instanceId)
)
const models = ref<string[]>([])
const approval = ref(false)
let pending = 0
watch(
  () => draft.value.provider,
  async (provider) => {
    const version = ++pending
    models.value = []
    approval.value = false
    try {
      const reply = await api.native.capabilities(provider)
      if (version !== pending || !('value' in reply)) return
      models.value = reply.value.models.map((model) => model.id)
      approval.value = canApprove(reply.value)
    } catch {
      /* Beim Senden wird die Verfügbarkeit erneut geprüft. */
    }
  },
  { immediate: true }
)
const baseId = useId()
const input = ref<HTMLTextAreaElement>()
const branches = ref<string[]>([])
const defaultBase = ref('')
const selectedNotes = ref<number[]>([])
const disabled = computed(() => draft.value.busy || draft.value.submitted)
const title = computed(() => draft.value.title.trim() || draftTitle(draft.value.prompt))
const branch = computed(() => draft.value.branch.trim() || draftBranch(title.value))
const base = computed(() => draft.value.base.trim() || defaultBase.value)
const ready = computed(
  () =>
    draft.value.prompt.trim() && !disabled.value && (!creating.value || !!(base.value && branch.value && title.value))
)
const unavailable = computed(
  () => props.pr && (!props.pr.contextId || !props.pr.worktree || props.pr.closed || props.pr.merged)
)
const templates = computed(() => words.value.templates)
function insert(value: string) {
  const current = draft.value
  if (disabled.value || !value) return
  if (current.prompt !== value) current.prompt = [current.prompt, value].filter(Boolean).join('\n\n')
  void nextTick(() => {
    input.value?.focus()
    input.value?.scrollIntoView({ block: 'nearest' })
  })
}
function template(event: Event) {
  const control = event.currentTarget
  if (!props.pr || !(control instanceof HTMLSelectElement)) return
  const notes = props.pr.notes.filter((_, index) => selectedNotes.value.includes(index))
  insert(
    fillPrPrompt(
      control.value,
      props.pr,
      notes.map((n) => n.text)
    )
  )
  control.value = ''
}
watch(key, () => {
  selectedNotes.value = []
})
watch(
  () => props.prompt,
  (text) => {
    if (text) insert(text)
  },
  { immediate: true }
)
watch(
  creating,
  async () => {
    if (!creating.value) return
    if (!props.contextId && !props.newContext && !contexts.loaded) void contexts.load()
    try {
      const reply = await api.gitBar.branches()
      if (!reply.ok) return
      branches.value = reply.local.map((b) => b.name)
      defaultBase.value = suggestedBase(reply.local, reply.defaultRemote)
    } catch {
      /* Manuelle Basis bleibt verfügbar. */
    }
  },
  { immediate: true }
)
async function send() {
  if (!ready.value || unavailable.value) return
  if (props.planning && !environment.environment?.path) {
    draft.value.error = 'checkout'
    return
  }
  const submitting = key.value
  const result = await drafts.submit(key.value, {
    contextId: context.value || undefined,
    pr: props.pr,
    planningPath: props.planning ? environment.environment?.path : undefined,
    fields: {
      title: title.value,
      description: draft.value.description,
      base: base.value,
      branch: branch.value,
      tickets: draft.value.tickets
        .split(/[,\n]/)
        .map((ticket) => ticket.trim())
        .filter(Boolean)
    }
  })
  if (!result || submitting !== key.value) return
  if (result.pr && creating.value) emit('created', result.pr.id)
  emit('started', result.id)
}
</script>
<template>
  <p v-if="unavailable" role="status">{{ words.unavailable }}</p>
  <form v-else class="pr-draft" @submit.prevent="send">
    <fieldset :disabled="disabled">
      <label v-if="creating && !contextId && !newContext"
        >{{ messages.workContexts.title }}
        <select v-model="selected">
          <option value="">{{ messages.workContexts.newContext }}</option>
          <option
            v-for="c in contexts.contexts.filter((row) => !row.state || row.state === 'active')"
            :key="c.id"
            :value="c.id"
          >
            {{ c.title }}
          </option>
        </select></label
      >
      <textarea
        ref="input"
        v-model="draft.prompt"
        rows="3"
        :aria-label="words.message"
        :placeholder="words.message"
        required
      />
      <template v-if="creating">
        <div class="line">
          <label
            >{{ words.branch
            }}<input v-model="draft.branch" :placeholder="branch" :disabled="!!draft.created" maxlength="200"
          /></label>
          <label
            >{{ words.base
            }}<input v-model="draft.base" :placeholder="defaultBase" :list="baseId" :disabled="!!draft.created"
          /></label>
          <datalist :id="baseId"><option v-for="name in branches" :key="name" :value="name" /></datalist>
        </div>
        <details>
          <summary>{{ title || words.details }}</summary>
          <label
            >{{ words.title
            }}<input v-model="draft.title" :disabled="!!draft.context" :placeholder="title" maxlength="200"
          /></label>
          <label
            >{{ words.description }}<textarea v-model="draft.description" :disabled="!!draft.created" rows="2" />
          </label>
          <label>{{ words.tickets }}<input v-model="draft.tickets" :disabled="!!draft.created" /></label>
        </details>
      </template>
      <details v-if="pr?.notes.length">
        <summary>{{ words.notes }} · {{ selectedNotes.length }}</summary>
        <label v-for="(note, index) in pr.notes" :key="index"
          ><input type="checkbox" v-model="selectedNotes" :value="index" /> {{ note.text }}</label
        >
      </details>
      <div class="line">
        <select v-if="pr" :aria-label="words.template" @change="template">
          <option value="">{{ words.template }}</option>
          <option v-for="item in templates" :key="item.title" :value="item.text">{{ item.title }}</option>
        </select>
        <select
          v-model="draft.provider"
          @change="
            draft.model = undefined;
            draft.approval = false
          "
          :disabled="!!draft.session"
          :aria-label="words.agent"
        >
          <option :value="targets.claudeChat.instanceId">{{ words.claude }}</option>
          <option :value="targets.chat.instanceId">{{ words.codex }}</option>
        </select>
        <select v-if="models.length" v-model="draft.model" :aria-label="messages.nativeOptions.model">
          <option :value="undefined">{{ messages.nativeOptions.providerDefault }}</option>
          <option v-for="model in models" :key="model" :value="model">{{ model }}</option>
        </select>
        <label v-if="approval && !planning"
          ><input type="checkbox" v-model="draft.approval" />{{ messages.nativeOptions.profiles.approval }}</label
        >
        <span
          >{{ pr?.branch || (planning ? words.planning : words.local) }} ·
          {{ draft.approval ? messages.nativeOptions.profiles.approval : words.readOnly }}</span
        >
        <button class="button" type="button" v-if="!inline && creating" @click="emit('cancel')">
          {{ messages.workContexts.cancel }}
        </button>
        <button type="submit" class="button primary" :disabled="!ready">
          {{ draft.busy ? words.starting : words.send }}
        </button>
      </div>
    </fieldset>
    <p v-if="draft.error" role="alert">{{ words.errors[draft.error] }}</p>
    <p v-if="draft.error && draft.created">{{ draft.created.title }} · {{ draft.created.branch }}</p>
  </form>
</template>
<style scoped>
.pr-draft {
  border: 1px solid var(--composer-edge);
  border-radius: var(--composer-radius);
  padding: 10px;
  background: var(--composer-background);
  overflow-wrap: anywhere;
}
fieldset,
details[open] {
  display: grid;
  min-width: 0;
  gap: 8px;
  border: 0;
  margin: 0;
  padding: 0;
}
.line,
label {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  min-width: 0;
  color: var(--muted);
}
label {
  flex: 1 1 155px;
}
label input:not([type='checkbox']),
label select {
  flex: 1;
  min-width: 90px;
}
textarea {
  width: 100%;
  resize: vertical;
}
.line span {
  flex: 1;
  font-size: 12px;
}
select,
input {
  max-width: 100%;
}
summary {
  cursor: pointer;
  color: var(--muted);
}
[role='alert'] {
  color: var(--amber);
}
</style>
