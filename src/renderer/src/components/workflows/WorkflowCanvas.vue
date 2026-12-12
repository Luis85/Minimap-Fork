<script setup lang="ts">
import { computed, markRaw, ref } from 'vue'
import type { WorkflowHistory } from '../../../../shared/workflows/edit'
import { validateWorkflow } from '../../../../shared/workflows/validation'
import { useMessages } from '../../composables/use-i18n'
import { useWorkflowEditor } from '../../composables/use-workflow-editor'
import { elements, type ElementKind } from '../../workflows/diagram'
import CanvasSurface from '../canvas/CanvasSurface.vue'
import AppIcon from '../ui/AppIcon.vue'
import WorkflowElementFields from './WorkflowElementFields.vue'
import WorkflowMark from './WorkflowMark.vue'
import WorkflowShape from './WorkflowShape.vue'
import WorkflowSequence from './WorkflowSequence.vue'

const props = withDefaults(defineProps<{ editable?: boolean; active?: boolean; statuses?: Record<string, string> }>(), {
  editable: true,
  active: true,
  statuses: () => ({})
})
const history = defineModel<WorkflowHistory>('history', { required: true })
const selectedId = defineModel<string | undefined>('selectedId')
const t = useMessages()
const labels = computed(() => t.value.workflows.canvas)
const {
  root,
  inspector,
  palette,
  inspecting,
  checking,
  invalid,
  source,
  appending,
  doc,
  parent,
  node,
  marker,
  controller,
  chosen,
  contents,
  clipboard,
  commit,
  step,
  remove,
  append,
  connect,
  add,
  fit,
  showScope,
  open,
  focusElement,
  layout,
  copy,
  paste,
  key,
  cancel
} = useWorkflowEditor({
  history,
  selectedId,
  editable: () => props.editable,
  active: () => props.active,
  statuses: () => props.statuses
})
const nodeTypes = { process: markRaw(WorkflowShape) }
const edgeTypes = { sequence: markRaw(WorkflowSequence) }
const zoom = computed(() => controller.flow.viewport.value.zoom)
const findings = computed(() => validateWorkflow(doc.value).findings)
const dragging = ref<ElementKind>()
function drag(event: DragEvent, kind: ElementKind) {
  dragging.value = kind
  event.dataTransfer?.setData('application/x-minimap-element', kind)
}
function drop(event: DragEvent) {
  if (!dragging.value || !props.editable) return
  const point = controller.flow.screenToFlowPosition({ x: event.clientX, y: event.clientY })
  void add(dragging.value, point)
  dragging.value = undefined
}
function findingName(id: string) {
  const item = doc.value.nodes.find((n) => n.id === id)
  return item?.name || (item ? labels.value.kinds[item.kind] : doc.value.name)
}
defineExpose({ focusElement, fit })
</script>
<template>
  <section ref="root" class="editor" tabindex="-1" :aria-label="t.workflows.title" @keydown="key">
    <div class="strip">
      <button v-if="parent" class="button quiet" type="button" @click="showScope(parent.parentId)">
        <AppIcon name="back" />{{ parent.name || labels.kinds.subprocess }}
      </button>
      <template v-if="editable">
        <button type="button" class="button quiet" :aria-pressed="palette" @click="palette = !palette">
          <AppIcon name="panel" />{{ labels.elements }}
        </button>
        <button type="button" class="button quiet" :disabled="!history.past.length" @click="step('undo')">
          {{ labels.undo }}
        </button>
        <button type="button" class="button quiet" :disabled="!history.future.length" @click="step('redo')">
          {{ labels.redo }}
        </button>
        <button type="button" class="button quiet" :disabled="!contents.length" @click="layout">
          {{ labels.layout }}
        </button>
        <button type="button" class="button quiet" :aria-pressed="checking" @click="checking = !checking">
          {{ labels.validate }}
        </button>
      </template>
      <button type="button" class="button quiet" :aria-pressed="inspecting" @click="inspecting = !inspecting">
        <AppIcon name="settings" />{{ labels.inspector }}
      </button>
    </div>
    <div v-if="checking" class="checks">
      <span v-if="!findings.length" role="status">{{ labels.valid }}</span>
      <button
        v-for="issue in findings"
        :key="issue.elementId + issue.code"
        type="button"
        class="button quiet"
        @click="focusElement(issue.elementId)"
      >
        {{ findingName(issue.elementId) }} · {{ labels.findings[issue.code] }}
      </button>
    </div>
    <div class="shell">
      <aside v-if="palette && editable" class="palette" :aria-label="labels.elements">
        <strong>{{ appending ? labels.append : labels.elements }}</strong>
        <button
          v-for="kind in elements"
          :key="kind"
          type="button"
          class="button quiet"
          :data-kind="kind"
          draggable="true"
          :disabled="appending && (kind === 'start' || kind === 'lane')"
          @dragstart="drag($event, kind)"
          @dragend="dragging = undefined"
          @click="add(kind)"
        >
          <WorkflowMark :kind="kind" /> {{ labels.kinds[kind] }}
        </button>
      </aside>
      <div class="stage" :class="{ compact: zoom < 0.65 }" @dragover.prevent @drop.prevent="drop">
        <CanvasSurface
          :controller="controller"
          :node-types="nodeTypes"
          :edge-types="edgeTypes"
          @node-double-click="open($event.node.id)"
        >
          <template #markers>
            <svg width="0" height="0" aria-hidden="true">
              <defs>
                <marker :id="marker" markerWidth="8" markerHeight="8" refX="8" refY="4" orient="auto">
                  <path d="M0 0 L8 4 L0 8 Z" fill="var(--muted)" />
                </marker>
              </defs>
            </svg>
          </template>
        </CanvasSurface>
        <div v-if="source || invalid" class="message" role="status">
          {{ invalid ? labels.invalid : appending ? labels.append : labels.target }}
          <button class="button quiet" type="button" :aria-label="labels.close" @click="cancel">
            <AppIcon name="close" />
          </button>
        </div>
        <div class="zoom">
          <button type="button" class="button quiet" :aria-label="labels.zoomOut" @click="controller.flow.zoomOut()">
            −
          </button>
          <span>{{ Math.round(zoom * 100) }}%</span>
          <button type="button" class="button quiet" :aria-label="labels.zoomIn" @click="controller.flow.zoomIn()">
            <AppIcon name="plus" />
          </button>
          <button type="button" class="button quiet" @click="fit">{{ labels.fit }}</button>
        </div>
      </div>
      <aside
        v-if="inspecting"
        ref="inspector"
        class="inspector form-dialog"
        tabindex="-1"
        :aria-label="labels.inspector"
      >
        <strong>{{ labels.inspector }}</strong>
        <div v-if="editable" class="actions">
          <template v-if="node && node.kind !== 'end'">
            <button class="button" type="button" :aria-label="labels.append" @click="append(node.id)">
              <AppIcon name="plus" />
            </button>
            <button class="button" type="button" @click="connect">{{ labels.connect }}</button>
          </template>
          <button class="button quiet" type="button" :disabled="!chosen.length" @click="copy">{{ labels.copy }}</button>
          <button class="button quiet" type="button" :disabled="!clipboard" @click="paste">{{ labels.paste }}</button>
          <button class="button quiet" type="button" :disabled="!chosen.length" @click="remove">
            {{ labels.remove }}
          </button>
        </div>
        <WorkflowElementFields
          :doc="doc"
          :selected-id="selectedId"
          :editable="editable"
          @change="commit"
          @open="open"
        />
        <slot name="inspector" :selected-id="selectedId"
          ><p v-if="!selectedId" class="hint">{{ labels.select }}</p></slot
        >
      </aside>
    </div>
  </section>
</template>
<style scoped>
.editor,
.stage,
.shell {
  display: flex;
  flex: 1;
  min-width: 0;
  min-height: 0;
}
.editor {
  flex-direction: column;
  container-type: inline-size;
}
.strip,
.checks,
.actions,
.message,
.zoom {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.strip,
.checks {
  padding: 6px 12px;
  border-bottom: 1px solid var(--line);
  background: var(--sidebar);
}
.checks {
  max-height: 100px;
  overflow: auto;
}
.stage {
  position: relative;
  overflow: hidden;
}
.palette,
.inspector {
  display: flex;
  flex-direction: column;
  gap: 8px;
  overflow: auto;
  background: var(--sidebar);
  padding: 14px;
  min-width: 0;
}
.palette {
  width: 168px;
  border-right: 1px solid var(--line);
}
.inspector {
  width: 260px;
  border-left: 1px solid var(--line);
}
.palette button {
  justify-content: flex-start;
  white-space: normal;
  text-align: start;
}
.zoom,
.message {
  position: absolute;
  background: var(--sidebar);
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
  padding: 4px;
  left: 12px;
  bottom: 12px;
  z-index: 5;
}
.message {
  top: 12px;
  bottom: auto;
}
.compact :deep(.shape:not(.lane) .caption) {
  display: none;
}
.compact :deep(.symbol) {
  font-size: var(--text-display);
}
.stage :deep(.vue-flow__node) {
  background: transparent;
  border: 0;
  color: inherit;
}
@container (max-width:760px) {
  .shell {
    flex-direction: column;
  }
  .palette,
  .inspector {
    width: auto;
    max-height: 32%;
    border: 0;
  }
  .palette {
    flex-direction: row;
    align-items: center;
  }
  .palette button {
    white-space: nowrap;
    flex-shrink: 0;
  }
}
</style>
