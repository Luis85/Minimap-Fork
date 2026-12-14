<script setup lang="ts">
import {
  computed,
  defineAsyncComponent,
  onBeforeUnmount,
  ref,
  shallowRef,
  useId,
  useTemplateRef,
  watch,
  watchEffect
} from 'vue'
import { api } from '../../app/api'
import { fileReasonText } from '../../../../shared/file-problem'
import { useMessages } from '../../composables/use-i18n'
import { useEditingStore } from '../../stores/editing'
import { diagramParts, diagramPicture } from '../../preview/diagram-picture'
import type { DocumentImage } from '../../preview/document-image'
import { picturePng } from '../../preview/image-copy'
import ModalDialog from '../ui/ModalDialog.vue'

const ImageViewer = defineAsyncComponent(() => import('./ImageViewer.vue'))
const props = defineProps<{ block: HTMLElement; path?: string | undefined }>()
const messages = useMessages()
const labels = computed(() => messages.value.diagrams)
const edits = useEditingStore()
const controls = props.block.querySelector<HTMLElement>('.diagram-tools')
const code = props.block.querySelector('pre')
const svg = props.block.querySelector('svg')!
const source = ref(false)
const tone = ref('document')
const viewer = shallowRef<DocumentImage>()
const trigger = useTemplateRef('trigger')
// Während der Bildaufbereitung ist der Auslöser deaktiviert und verliert seinen Fokus.
watch(
  viewer,
  (image) => {
    if (!image) trigger.value?.focus({ preventScroll: true })
  },
  { flush: 'post' }
)
const feedback = ref('')
const format = ref<'svg' | 'png'>()
const name = ref(labels.value.defaultName)
const problem = ref('')
const busy = ref(false)
const title = useId()
let disposed = false

watchEffect(() => {
  props.block.setAttribute('data-tone', tone.value)
  props.block.toggleAttribute('data-source', source.value)
  if (code) code.hidden = !source.value
  svg.style.display = source.value ? 'none' : ''
})
async function copy() {
  const result = await api.clipboard.writeText(code?.textContent ?? '').catch(() => undefined)
  feedback.value = result?.ok ? labels.value.copied : labels.value.failed
}
function close() {
  if (viewer.value) URL.revokeObjectURL(viewer.value.url)
  viewer.value = undefined
}
onBeforeUnmount(() => {
  disposed = true
  close()
})
async function enlarge() {
  if (busy.value) return
  busy.value = true
  const image = await diagramPicture(svg, labels.value.diagram).catch(() => undefined)
  busy.value = false
  if (!image) feedback.value = labels.value.failed
  else if (disposed) URL.revokeObjectURL(image.url)
  else viewer.value = image
}

async function png() {
  const image = await diagramPicture(svg, labels.value.diagram)
  if (!image) return undefined
  try {
    return await picturePng(image)
  } finally {
    URL.revokeObjectURL(image.url)
  }
}

function ask(kind: 'svg' | 'png') {
  format.value = kind
  problem.value = ''
  feedback.value = ''
}
async function save() {
  if (!props.path || busy.value || !format.value) return
  const base = { path: props.path, name: name.value.trim() }
  busy.value = true
  try {
    const data = format.value === 'png' ? await png() : undefined
    if (disposed || props.path !== base.path) return
    const result =
      format.value === 'svg'
        ? await edits.exportDiagram({ ...base, format: 'svg', parts: diagramParts(svg) })
        : data
          ? await edits.exportDiagram({ ...base, format: 'png', data })
          : { reason: 'invalid' as const }
    if ('reason' in result) {
      problem.value =
        result.reason === 'invalid' ? labels.value.failed : fileReasonText(result.reason, messages.value.failures.file)
      return
    }
    feedback.value = labels.value.saved(result.path)
    format.value = undefined
  } catch {
    problem.value = labels.value.failed
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <Teleport v-if="controls" :to="controls">
    <select v-model="tone" :aria-label="labels.theme">
      <option v-for="(label, key) in labels.themes" :key="key" :value="key">{{ label }}</option>
    </select>
    <button class="button diagram-source" type="button" :aria-pressed="source" @click="source = !source">
      {{ source ? labels.show : labels.source }}
    </button>
    <button class="button diagram-copy" type="button" @click="copy">{{ labels.copy }}</button>
    <button ref="trigger" class="button diagram-full" type="button" :disabled="busy" @click="enlarge">
      {{ labels.large }}
    </button>
    <button v-if="path" class="button diagram-svg" type="button" :title="labels.title(labels.svg)" @click="ask('svg')">
      {{ labels.svg }}
    </button>
    <button v-if="path" class="button diagram-png" type="button" :title="labels.title(labels.png)" @click="ask('png')">
      {{ labels.png }}
    </button>
    <span role="status">{{ feedback }}</span>
  </Teleport>
  <ImageViewer v-if="viewer" :initial="viewer" :images="[viewer]" fullscreen @close="close" />
  <ModalDialog
    v-if="format && path"
    class="modal-dialog diagram-export"
    :aria-labelledby="title"
    return-focus
    :busy="busy"
    @close="format = undefined"
  >
    <header class="dialog-heading"><h1 :id="title">{{ labels.title(labels[format]) }}</h1></header>
    <form @submit.prevent="save">
      <label>{{ labels.name }}<input v-model="name" autofocus required maxlength="140" :disabled="busy" /></label>
      <p>{{ labels.destination(path) }}</p>
      <p v-if="problem" role="alert" class="failure">{{ problem }}</p>
      <footer class="actions">
        <button class="button quiet" type="button" :disabled="busy" @click="format = undefined">
          {{ messages.files.editing.cancel }}
        </button>
        <button class="button primary" :disabled="busy || !name.trim()" type="submit">{{ labels.save }}</button>
      </footer>
    </form>
  </ModalDialog>
</template>
<style scoped>
.diagram-export {
  width: min(440px, calc(100vw - 32px));
}
label,
p {
  display: grid;
  gap: 5px;
  margin: 14px 16px;
  overflow-wrap: anywhere;
}
input {
  min-width: 0;
}
p {
  color: var(--muted);
}
.failure {
  color: var(--red);
}
</style>
