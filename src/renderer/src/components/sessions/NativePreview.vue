<script setup lang="ts">
import { computed, ref, shallowRef, onMounted, onBeforeUnmount, watch } from 'vue'
import type { NativeSnapshot } from '../../../../shared/sessions/native-session'
import type { NativeCapabilities } from '../../../../shared/sessions/native-provider'
import type { PreviewState, PreviewRequest } from '../../../../shared/sessions/native-preview'
import { devUrlSource, sourceUrl } from '../../../../shared/studio/source'
import { addressOf } from '../../../../shared/browser'
import type { Draft } from '../../stores/native-chat'
import { useMessages } from '../../composables/use-i18n'
import { useFollowers } from '../../composables/use-followers'
import { useInterval } from '../../composables/use-dom-event'
import { useBrowserMarkingStore, type CommentRequest } from '../../stores/browser-marking'
import { useBrowserTabsStore } from '../../stores/browser-tabs'
import { useNativePreview } from '../../stores/native-preview'
import { surfaceOf } from '../../browser/tabs'
import { addEvidence, selectedDetails } from '../../sessions/native-evidence'
import BrowserModeBar from '../browser/BrowserModeBar.vue'
import BrowserNavBar from '../browser/BrowserNavBar.vue'
import GuestProblem from '../browser/GuestProblem.vue'
import GuestSurface from '../browser/GuestSurface.vue'
import ModalDialog from '../ui/ModalDialog.vue'
import NativePreviewControl from './NativePreviewControl.vue'
import NativeVerification from './NativeVerification.vue'
import NativePreviewAddress from './NativePreviewAddress.vue'

const props = defineProps<{
  hidden?: boolean
  docked?: boolean
  snapshot: NativeSnapshot
  draft: Draft
  title: string
  disabled: boolean
  capabilities: NativeCapabilities | undefined
}>()
const emit = defineEmits<{ close: [focus?: boolean] }>()
const messages = useMessages()
const t = computed(() => messages.value.nativeActions)
const session = props.snapshot.sessionId
const preview = useNativePreview()
const tabs = useBrowserTabsStore()
const marking = useBrowserMarkingStore()
useFollowers([tabs, marking])
const previous = preview.previous(session)
const address = ref(previous?.address ?? '')
const feedback = ref('')
const selected = ref('')
const included = ref('')
const problem = ref('')
const state = shallowRef<PreviewState>()
const busy = ref(false)
const tab = computed(() => (tabs.active?.chat && tabs.active.prototypeId === session ? tabs.active : undefined))
const access = computed(() => tab.value?.guest)
const permit = computed(() => (state.value?.agent?.tabId === tab.value?.id ? state.value?.agent : undefined))
const controlDisabled = computed(() => props.disabled || busy.value)
const surface = computed(() => (tab.value ? surfaceOf(tab.value) : 'blank'))
const rejectedAddress = computed(
  () => tab.value?.rejected ?? (tab.value?.source ? addressOf(tab.value.source) : address.value)
)
const output = computed(() => [state.value?.output, state.value?.console].filter(Boolean).join('\n'))
const images = computed(
  () =>
    props.capabilities?.features.attachments === 'confirmed' &&
    props.capabilities.models.some((m) => m.id === props.draft.options?.model && m.images)
)
const showFooter = computed(() => !!tab.value || !!included.value || !!feedback.value)
const noImage = computed(() => busy.value || !images.value || !tab.value?.guest || surface.value !== 'guest')
const imageTitle = computed(() => (images.value ? t.value.image : t.value.limit))
let disposed = false
let revision = 0
let polling = false
function blocked() {
  return disposed || props.disabled || props.snapshot.sessionId !== session
}
async function request(action: PreviewRequest['action']) {
  const token = ++revision
  const result = await preview.request(session, action)
  if (token !== revision || blocked()) return
  if (!result) {
    problem.value = t.value.failed
    return
  }
  state.value = {
    ...result,
    scripts: action.kind === 'status' || action.kind === 'start' ? result.scripts : (state.value?.scripts ?? [])
  }
  return result
}
async function run(action: PreviewRequest['action']) {
  if (busy.value || blocked()) return
  busy.value = true
  problem.value = ''
  try {
    await request(action)
  } finally {
    busy.value = false
  }
}
onMounted(() => void run({ kind: 'status' }))
async function poll() {
  polling = true
  try {
    await request({ kind: 'poll' })
  } finally {
    polling = false
  }
}
useInterval(
  () => void poll(),
  1400,
  () => !busy.value && !polling && !!state.value && (!!tab.value || state.value.server !== 'stopped')
)

async function open() {
  if (tabs.tabs.some((tab) => tab.check)) {
    problem.value = messages.value.nativeDesk.occupied
    return
  }
  const source = devUrlSource(address.value)
  if ('reason' in source) {
    problem.value = t.value.local
    return
  }
  if (busy.value || blocked()) return
  busy.value = true
  problem.value = ''
  try {
    if (!(await request({ kind: 'allow', origin: source.origin }))) return
    const id = await tabs.openCheckTab(source, session, true, () => !blocked())
    if (blocked()) return
    if (typeof id !== 'string') {
      problem.value = t.value.failed
      return
    }
    if (previous?.address === sourceUrl(source)) tabs.setViewport(previous.viewport)
  } finally {
    busy.value = false
  }
}
function publicAddress(url?: string) {
  if (!url) return
  const source = devUrlSource(url.split(/[?#]/)[0] ?? '')
  if (!('reason' in source)) return sourceUrl(source)
}
function remember() {
  const current = tab.value
  if (current?.source?.kind !== 'url' || current.problem) return
  const source = devUrlSource(publicAddress(current.guest?.url) ?? addressOf(current.source))
  if ('reason' in source) return
  address.value = sourceUrl(source)
  preview.remember(session, address.value, current.viewport)
}
async function disconnect() {
  remember()
  const own = tabs.tabs.find((item) => item.chat && item.prototypeId === session)
  const release = preview.request(session, { kind: 'release' })
  if (own) await tabs.closeTab(own.id)
  await release
}
onBeforeUnmount(() => {
  disposed = true
  void disconnect()
})
watch(
  () => [props.snapshot.sessionId, props.disabled],
  () => {
    if (blocked()) emit('close')
  }
)
function selectOutput(event: Event) {
  const field = event.target
  if (field instanceof HTMLTextAreaElement) selected.value = field.value.slice(field.selectionStart, field.selectionEnd)
}
function current(selection: CommentRequest) {
  return tab.value?.id === selection.tabId && tab.value.guest?.documentEpoch === selection.documentEpoch
}
function evidence(selection?: CommentRequest) {
  const frame = tabs.activeFrame
  const viewport = frame?.layout ?? (frame && { width: frame.width, height: frame.height })
  const data = {
    url: publicAddress(tab.value?.guest?.url),
    viewport,
    selection: selection?.kind === 'elements' ? selectedDetails(selection.targets) : selection?.area,
    output: included.value || undefined
  }
  return [feedback.value.trim(), t.value.evidence + '\n> ' + JSON.stringify(data)].filter(Boolean).join('\n\n')
}
async function attach(selection?: CommentRequest) {
  if (selection && !current(selection)) {
    problem.value = t.value.changed
    return
  }
  let image
  if (selection?.kind === 'area') {
    if (!images.value) {
      problem.value = t.value.limit
      return
    }
    image = (
      await preview.request(session, {
        kind: 'capture',
        tabId: selection.tabId,
        epoch: selection.documentEpoch,
        captureId: selection.capture.captureId
      })
    )?.image
    if (!image || !current(selection)) {
      problem.value = t.value.changed
      return
    }
  }
  if (blocked()) return
  if (!addEvidence(props.draft, evidence(selection), image)) {
    problem.value = t.value.limit
    return
  }
  emit('close', true)
}
async function add(selection?: CommentRequest, screen = false) {
  if (blocked() || busy.value) return
  busy.value = true
  try {
    if (!screen) return await attach(selection)
    const frame = tabs.activeFrame
    const guest = tab.value?.guest
    if (!frame || !guest) return
    const shot = await preview.screen(guest.tabId, guest.documentEpoch, frame.layout ?? frame)
    if (shot) await attach(shot)
    else problem.value = t.value.failed
  } finally {
    busy.value = false
  }
}
watch(
  () => marking.commentRequest,
  (value) => {
    if (value && value.tabId === tab.value?.id) void add(value)
  }
)
</script>
<template>
  <ModalDialog
    :docked="docked"
    class="modal-dialog chat-preview"
    :class="{ viewing: tab }"
    :aria-label="t.preview"
    return-focus
    @close="emit('close')"
  >
    <header>
      <strong>{{ t.preview }} · {{ title }}</strong>
      <button class="button quiet" type="button" @click="emit('close')">{{ t.close }}</button>
    </header>
    <template v-if="tab">
      <BrowserNavBar
        ><button class="button quiet back-preview" type="button" @click="disconnect">
          {{ t.scripts }}
        </button></BrowserNavBar
      >
      <BrowserModeBar :action="t.selection" />
      <div class="view">
        <GuestSurface
          v-if="surface === 'guest'"
          :in-dialog="!docked"
          :tab-id="tab.id"
          :viewport="tab.viewport"
          :hidden="!!hidden"
        />
        <GuestProblem
          v-else-if="surface !== 'blank'"
          :surface="surface"
          :address="rejectedAddress"
          @reload="tabs.reload()"
          @change-address="disconnect"
          @close="disconnect"
        />
      </div>
    </template>
    <template v-else>
      <NativePreviewAddress
        v-model="address"
        :state="state"
        :busy="busy"
        :previous="previous?.address"
        @open="open"
        @start="(script) => run({ kind: 'start', script, confirmed: true })"
        @stop="run({ kind: 'stop' })"
      />
    </template>
    <NativePreviewControl
      v-if="access"
      :snapshot="snapshot"
      :tab-id="access.tabId"
      :epoch="access.documentEpoch"
      :state="state"
      :disabled="controlDisabled"
      @refresh="poll"
    />
    <NativeVerification
      v-if="permit"
      :agent="permit"
      :snapshot="snapshot"
      :draft="draft"
      :hidden="!!hidden"
      @refresh="poll"
    />
    <details>
      <summary>{{ t.logs }}</summary>
      <textarea readonly :aria-label="t.logs" :placeholder="t.empty" :value="output" @select="selectOutput" />
      <button
        type="button"
        class="button"
        :disabled="!selected"
        @click="
          included = selected;
          selected = ''
        "
      >
        {{ t.include }}
      </button>
    </details>
    <button v-if="included" class="button quiet" type="button" @click="included = ''">
      {{ t.clear }} · {{ included.slice(0, 40) }}
    </button>
    <p v-if="problem" role="alert">{{ problem }}</p>
    <footer v-if="showFooter">
      <textarea v-model="feedback" rows="2" class="feedback" :aria-label="t.feedback" :placeholder="t.feedback" />
      <button
        v-if="tab"
        class="button preview-image"
        type="button"
        :title="imageTitle"
        :disabled="noImage"
        @click="add(undefined, true)"
      >
        {{ t.image }}
      </button>
      <button class="button primary add-preview" type="button" :disabled="busy" @click="add()">{{ t.add }}</button>
    </footer>
  </ModalDialog>
</template>
<style scoped src="./native-preview.css"></style>
