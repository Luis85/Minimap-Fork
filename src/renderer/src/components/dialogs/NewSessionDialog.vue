<script setup lang="ts">
import { computed, reactive, ref, useTemplateRef, watch } from 'vue'
import { supportsStudioStart } from '../../../../shared/studio/session-target'
import { acceptsTemplate, templateProfile } from '../../../../shared/workflow/template-agent'
import { type Effort, type Model, type NewSessionRequest, type PermissionMode } from '../../../../shared/new-session'
import { api } from '../../app/api'
import { useMessages } from '../../composables/use-i18n'
import { useTerminalDraft } from '../../composables/use-terminal-draft'
import { isStartShortcut, startRequest, ticketLinkFor } from '../../sessions/new-session-form'
import { shortcutsFor } from '../../menus/shortcuts'
import AppIcon from '../ui/AppIcon.vue'
import ErrorDetails from '../ui/ErrorDetails.vue'
import SessionStartFolder from './SessionStartFolder.vue'
import ModalDialog from '../ui/ModalDialog.vue'
import LinkSearch from '../sessions/LinkSearch.vue'
import TicketPreset from '../sessions/TicketPreset.vue'
import { useNewSessionStore } from '../../stores/new-session'
import { useStartupStore } from '../../stores/startup'
import { useWorkflowStateStore } from '../../stores/workflow-state'
import { anyLinkable } from '../../workflow/link-ticket'
import { useProviderSettingsStore } from '../../stores/provider-settings'
import { useDirectStart } from '../../composables/use-direct-start'
import { useSessionTarget } from '../../composables/use-session-target'
import NativeNewWorktree from './NativeNewWorktree.vue'
import NewAgentOptions from './NewAgentOptions.vue'
import SessionStartApproval from './SessionStartApproval.vue'
import SessionTargetChoice from './SessionTargetChoice.vue'
import NewSessionSummary from './NewSessionSummary.vue'
import NewSessionSettings from './NewSessionSettings.vue'
import type { DialogPreset, SessionLink } from '../../sessions/dialog-preset'
import { useNewSessionWorktree } from '../../composables/use-new-session-worktree'
import { NO_WORKTREE, NEW_WORKTREE } from '../../sessions/worktree-choice'

/**
 * Der Dialog „Neue Session“, als Fenster über dem Raster. Mit `preset` für ein
 * Ticket vorbefüllt, oder nur mit dem Prompt einer Vorlage (Session ohne Feature).
 */
const props = defineProps<{ preset?: DialogPreset | undefined }>()
const emit = defineEmits<{ cancel: []; start: [request: NewSessionRequest, ticket?: SessionLink] }>()

const { kind, key, choices, selected, loaded, native, direct, reload, status, available, offer } = useSessionTarget(
  props.preset
)
const providers = useProviderSettingsStore()
const launchDirect = useDirectStart()
const directPending = ref(false)
const directFailed = ref(false)
const agent = useTemplateRef('agent')
const folderSearch = useTemplateRef('folderSearch')
const linkSearch = useTemplateRef('linkSearch')

/** `''` steht in jeder Auswahl für „Standard“. */
const input = reactive({
  folder: '',
  model: '' as Model | '',
  effort: '' as Effort | '',
  permissionMode: '' as PermissionMode | '',
  // Jedes Mal leer, außer aus einem Ticket.
  name: props.preset?.name ?? '',
  prompt: props.preset?.prompt ?? ''
})
/** Das Ticket wechselt beim Start in die Zielspalte. */
const moveTicket = ref(props.preset?.ticket?.defaultMove ?? false)
/** „Verknüpfen mit“ ohne Ticket-Vorgabe (sessions/60); aus dem Board eines Features steht es schon da. */
const link = ref<SessionLink | undefined>(props.preset?.ticket ? undefined : props.preset?.link)
const board = useWorkflowStateStore()
const linkField = computed(() => !props.preset?.ticket && anyLinkable(board.features))
const {
  options,
  folders,
  environmentName,
  ready,
  failure,
  optionSummary,
  pickedMode,
  invalidChoice,
  bypass,
  changed,
  reset,
  optionsOpen
} = useTerminalDraft(input, props.preset, offer, direct)
const shortcut = shortcutsFor(api.host)
const t = useMessages()
/** „Starten“ ist aus, solange Claude Code nicht bereit ist (app-rahmen/32). */
const startup = useStartupStore()
// Worktree, Basis und der Absatz für den Agenten (worktree-management/04, 05, 07).
const background = computed(() => !native.value && !direct.value)
const { worktreeChoice, worktreeBase, worktreeInfo, requestedWorktree } = useNewSessionWorktree(
  props.preset,
  input,
  computed(() => !background.value)
)
const directLink = computed(() => !!(props.preset?.ticket || worktreeChoice.value !== NO_WORKTREE || link.value))
const chatFolder = computed(() => (worktreeChoice.value === NO_WORKTREE ? undefined : worktreeChoice.value))
const preparing = ref(false)
const created = ref(false)
const canCreate = computed(() => !!worktreeInfo.value?.names && !!worktreeInfo.value?.base && !created.value)
function chooseWorktree(path: string) {
  // Die Wahl baut das Kind ab, bevor sein finally den Vorbereitungszustand zurückmelden kann.
  preparing.value = false
  worktreeChoice.value = path
  created.value = true
}
const chatBlocked = computed(() => native.value && worktreeChoice.value === NEW_WORKTREE)
const requirement = props.preset?.agent
const ticket = props.preset?.ticket
const moveTitle = ticket?.moveTo?.title
const subtitle = computed(() =>
  ticket?.phase ? t.value.workflow.start.subtitle(ticket.phase.action, ticket.label) : undefined
)
const rows = props.preset ? 9 : 4
const locked = computed(() => !!agent.value?.locked || directPending.value || preparing.value)
const busy = computed(() => !loaded.value || locked.value)
const invalidTerminal = computed(() => background.value && invalidChoice.value)
const provisionTarget = computed(() =>
  chatBlocked.value && available.value && !incompatible.value ? selected.value : undefined
)
const chat = computed(() =>
  native.value && !chatBlocked.value && available.value && !incompatible.value ? selected.value : undefined
)
const confirmLabel = computed(() => {
  if (!requirement) return ''
  const labels = t.value.providerSettings
  if (!native.value) return labels.confirmTerminal
  return templateProfile(requirement) === 'approval' ? labels.confirmCoding : labels.confirmRead
})
const confirmed = ref(false)
watch([kind, () => input.permissionMode, () => agent.value?.profile], () => (confirmed.value = false))
const studioBlocked = computed(
  () => !!props.preset?.prototype && !!selected.value && !supportsStudioStart(selected.value)
)
const incompatible = computed(() => studioBlocked.value || templateIncompatible.value)
const templateIncompatible = computed(() => {
  if (!requirement || !selected.value) return false
  if (!acceptsTemplate(requirement, selected.value)) return true
  if (requirement.mode !== 'configured' || native.value) return false
  return direct.value || input.model !== requirement.model || (input.effort || null) !== requirement.effort
})
const startBlocked = computed(() => {
  if (!available.value || incompatible.value || (requirement && !confirmed.value)) return true
  if (native.value) return chatBlocked.value || !agent.value?.canStart
  if (direct.value) return directPending.value || directLink.value
  return !ready.value || !!startup.sessionBlock || invalidChoice.value
})

// Auch wenn nach dem Start erst die Übersicht erneut geladen werden muss, gilt die ursprüngliche Zuordnung.
let agentTicket: SessionLink | undefined
async function startAgent() {
  if (preparing.value || !agent.value || !agent.value.canStart || linkSearch.value?.settle() === false) return
  if (!agent.value.accepted) agentTicket = ticketLinkFor(props.preset, moveTicket.value, link.value)
  if (!agent.value.accepted && agentTicket && 'path' in agentTicket) {
    assignmentFailed.value = false
    const current = agent.value
    preparing.value = true
    const secured = await board.beginAssignment(agentTicket.path)
    preparing.value = false
    if (!secured) {
      assignmentFailed.value = true
      return
    }
    if (agent.value !== current) return
  }
  const started = await agent.value.start(input.name, input.prompt)
  if (started && agent.value && selected.value) {
    void providers.remember(selected.value)
    useNewSessionStore().showAgent(started, agentTicket)
  }
}
async function startDirect() {
  const target = selected.value
  if (!target || !folderSearch.value?.settle()) return
  directPending.value = true
  directFailed.value = false
  try {
    const started = await launchDirect(target, {
      name: input.name,
      prompt: input.prompt,
      ...(input.folder && { folder: input.folder })
    })
    if (!started) {
      directFailed.value = true
      return
    }
    emit('cancel')
  } catch {
    directFailed.value = true
  } finally {
    directPending.value = false
  }
}
function submit(): void {
  if (startBlocked.value) return
  if (direct.value) {
    void startDirect()
    return
  }
  if (native.value) {
    void startAgent()
    return
  }
  if (!ready.value || startup.sessionBlock || !folderSearch.value?.settle() || linkSearch.value?.settle() === false) {
    return
  }
  const worktree = requestedWorktree()
  emit(
    'start',
    { ...startRequest(input), ...(worktree && { worktree }) },
    ticketLinkFor(props.preset, moveTicket.value, link.value)
  )
}

const terminalFailure = computed(() => (native.value || direct.value ? undefined : failure.value))
const showReset = computed(() => !native.value && !direct.value && changed.value)
const startHint = computed(() => (native.value || direct.value ? undefined : startup.sessionBlockText))
const startLabel = computed(() => {
  const labels = t.value.sessionDialogs.newSession
  return agent.value?.accepted ? labels.native.openSession : labels.start
})

const assignmentFailed = ref(false)
const targetStatus = computed(() =>
  assignmentFailed.value
    ? t.value.workflow.board.assignmentFailed
    : studioBlocked.value
      ? t.value.studio.reasons['unsupported-session']
      : startHint.value
        ? startHint.value + ' · ' + t.value.sessionDialogs.newSession.native.alternative
        : status.value
)

function keydown(event: KeyboardEvent): void {
  const { matches, start } = isStartShortcut(event, shortcut.modifier)
  if (!matches) return
  event.preventDefault()
  if (start) submit()
}
</script>

<template>
  <!--
    Ein modales <dialog>: Das Raster dahinter ist so lange nicht bedienbar.
    Esc löst „cancel“ aus. Schließt der Browser ohne dieses Ereignis, zählt
    „close“. Ein Klick daneben schließt nicht, sonst ginge der Text verloren.
  -->
  <ModalDialog
    class="modal-dialog form-dialog new-session-dialog"
    aria-labelledby="new-session-title"
    :busy="preparing"
    return-focus
    @close="$emit('cancel')"
    @keydown="keydown"
  >
    <header class="dialog-heading">
      <div class="heading-text">
        <h1 id="new-session-title">{{ t.sessionDialogs.newSession.title }}</h1>
        <!-- Was die Session mit dem Ticket tut: „Triagieren · #02“ (workflow-board/32). -->
        <p v-if="subtitle" class="subtitle">{{ subtitle }}</p>
      </div>
      <button
        type="button"
        class="button quiet close"
        :disabled="preparing"
        :aria-label="t.sessionDialogs.closeDialog"
        @click="$emit('cancel')"
      >
        <AppIcon name="close" />
      </button>
    </header>
    <div class="fields">
      <TicketPreset v-if="ticket" :ticket="ticket" />
      <div v-if="terminalFailure" class="failure" role="alert">
        {{ terminalFailure.text }}
        <ErrorDetails :error="terminalFailure" />
      </div>

      <!-- Der Auftrag bleibt beim Wechsel von Anbieter und Art erhalten. -->
      <label class="field">
        <span class="caption"
          >{{ t.sessionDialogs.newSession.name }} <small>{{ t.sessionDialogs.newSession.optional }}</small></span
        >
        <input v-model="input.name" :readonly="locked" type="text" autocomplete="off" />
      </label>

      <SessionTargetChoice
        v-model="kind"
        :choices="choices"
        :selected="selected"
        :disabled="busy"
        :key-of="key"
        :status="targetStatus"
        @reload="reload()"
      />
      <KeepAlive>
        <NewAgentOptions
          v-if="chat"
          :key="JSON.stringify([chat.instanceId, chatFolder])"
          ref="agent"
          :requirement="requirement"
          :instance-id="chat.instanceId"
          :initial-folder="chatFolder"
          :allow-create="canCreate"
          @create="worktreeChoice = NEW_WORKTREE"
        />
      </KeepAlive>
      <NativeNewWorktree
        v-if="provisionTarget"
        :provider="provisionTarget.instanceId"
        :info="worktreeInfo"
        :request="requestedWorktree()"
        v-model:base="worktreeBase"
        v-model:pending="preparing"
        @use="chooseWorktree"
        @back="worktreeChoice = NO_WORKTREE"
      />
      <SessionStartApproval
        v-model="confirmed"
        v-else
        :incompatible="templateIncompatible"
        :label="confirmLabel"
        :invalid="invalidTerminal"
      />
      <template v-if="background">
        <NewSessionSummary v-if="ticket" v-model="optionsOpen" :option-summary="optionSummary" :bypass="bypass" />
        <NewSessionSettings
          v-show="optionsOpen"
          v-model:model="input.model"
          v-model:effort="input.effort"
          v-model:permission-mode="input.permissionMode"
          :options="options"
          :picked-mode="pickedMode"
          :bypass="bypass"
        />
      </template>

      <label class="field">
        <span class="caption"
          >{{ t.sessionDialogs.newSession.prompt }} <small>{{ t.sessionDialogs.newSession.optional }}</small></span
        >
        <textarea v-model="input.prompt" :readonly="locked" :rows="rows" autofocus></textarea>
      </label>

      <div v-if="linkField" class="field" :inert="locked">
        <span class="caption"
          >{{ t.sessionDialogs.newSession.link }} <small>{{ t.sessionDialogs.newSession.optional }}</small></span
        >
        <LinkSearch ref="linkSearch" v-model="link" />
      </div>

      <!-- Nur wenn die Session das Ticket nach rechts bringt (`sessionMove`). -->
      <label v-if="moveTitle" class="move-ticket">
        <input v-model="moveTicket" type="checkbox" :disabled="locked" />
        {{ t.workflow.start.move(moveTitle) }}
      </label>

      <SessionStartFolder
        v-if="!native"
        ref="folderSearch"
        v-model="input.folder"
        :key="kind"
        v-model:choice="worktreeChoice"
        v-model:base="worktreeBase"
        :info="worktreeInfo"
        :folders="folders"
        :environment-name="environmentName"
        :direct="direct"
        :linked="directLink"
        :failed="directFailed"
      />
    </div>

    <div class="actions">
      <template v-if="showReset">
        <button
          type="button"
          class="button quiet reset"
          :title="t.sessionDialogs.newSession.resetHint"
          aria-describedby="new-session-reset-hint"
          @click="reset"
        >
          {{ t.sessionDialogs.newSession.reset }}
        </button>
        <span id="new-session-reset-hint" class="visually-hidden">{{ t.sessionDialogs.newSession.resetHint }}</span>
      </template>
      <button type="button" class="button quiet" :disabled="preparing" @click="$emit('cancel')">
        {{ t.sessionDialogs.cancel }} <kbd>Esc</kbd>
      </button>
      <button type="button" class="button primary start" :disabled="startBlocked" :title="startHint" @click="submit">
        {{ startLabel }}
        <kbd>{{ shortcut.label('Enter') }}</kbd>
      </button>
    </div>
  </ModalDialog>
</template>

<style scoped>
/* Rahmen, Kopf und Knopfleiste: `modal-dialog` in styles/dialogs.css; Felder: `form-dialog` in styles/forms.css. */
.new-session-dialog {
  width: min(640px, calc(100vw - 24px));
  overflow: hidden;
}

.new-session-dialog[open] {
  display: flex;
  flex-direction: column;
}

.fields {
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: auto;
  gap: 10px;
  padding: 14px 16px;
}

.heading-text {
  min-width: 0;
}

/* Zeile unter dem Titel: `.subtitle` in styles/dialogs.css, hier enger und fett. */
.subtitle {
  margin: 2px 0 0;
  font-weight: 600;
}

.move-ticket {
  display: flex;
  align-items: center;
  gap: 8px;
}

.failure {
  margin: 0;
  color: var(--red);
  overflow-wrap: anywhere;
}

.reset {
  margin-right: auto;
}

/* Aussehen der Felder: styles/fields.css. */
textarea,
.new-session-dialog :deep(input[type='text']) {
  width: 100%;
}

.actions {
  flex-wrap: wrap;
}
</style>
