<script setup lang="ts">
import { computed, ref, nextTick, onMounted, useTemplateRef, watch } from 'vue'
import { useWorkflowLibrary } from '../../composables/use-workflow-library'
import { useMessages } from '../../composables/use-i18n'
import { useViewStore } from '../../stores/view'
import { libraryError } from '../../workflows/library'
import AppIcon from '../ui/AppIcon.vue'
import WorkflowLibrary from './WorkflowLibrary.vue'
import RunMonitor from './monitor/RunMonitor.vue'
import RunHistory from './monitor/RunHistory.vue'
import WorkflowEditorActions from './WorkflowEditorActions.vue'
import WorkflowEditor from './WorkflowEditor.vue'
import WorkflowTransferDialog from './transfer/WorkflowTransferDialog.vue'
import WorkflowActionDialog from './WorkflowActionDialog.vue'

const props = defineProps<{ environmentPath: string }>()
const emit = defineEmits<{ back: [] }>()
const view = useViewStore()
const t = useMessages()
const l = computed(() => t.value.workflows.library)
const {
  store,
  target,
  selected,
  action,
  example,
  error,
  busy,
  loading,
  frozen,
  archived,
  show,
  close,
  submit,
  go,
  save,
  menu,
  refresh,
  accept
} = useWorkflowLibrary(() => props.environmentPath)
const transfer = ref<'import' | 'export'>()
function exportCurrent() {
  close()
  transfer.value = 'export'
}
function imported(file: string) {
  transfer.value = undefined
  void go(file)
}
const editorActive = computed(() => !action.value && !transfer.value)
const heading = useTemplateRef('heading')
function focus() {
  if (!action.value) heading.value?.focus({ preventScroll: true })
}
onMounted(focus)
watch([target, selected], async ([next, doc], [previous, before]) => {
  if (next === previous && doc?.id === before?.id) return
  await nextTick()
  focus()
})
const backLabel = computed(() => (selected.value ? t.value.workflows.title : t.value.sessionDialogs.lists.grid))
const pageTitle = computed(() => selected.value?.name || t.value.workflows.title)
const editorKey = computed(() => store.base?.file ?? '')
const status = computed(() => {
  if (!selected.value) return ''
  if (selected.value.version) return l.value.published + ' · ' + selected.value.version
  if (archived.value) return l.value.archived
  return store.dirty ? l.value.dirty : l.value.draft
})
const conflict = computed(() => !!selected.value && !!store.conflict)
const alert = computed(() => (!action.value && (selected.value || !target.value?.definition) ? error.value : ''))
function back() {
  if (selected.value) void go()
  else emit('back')
}
</script>
<template>
  <RunMonitor v-if="target?.run" :key="target.run" :run-id="target.run" active @close="go()" />
  <section v-else class="page has-back workflows">
    <header>
      <button class="button quiet back-link" type="button" @click="back"><AppIcon name="back" />{{ backLabel }}</button>
      <div class="title-row">
        <div class="identity">
          <h1 ref="heading" class="page-title" tabindex="-1">{{ pageTitle }}</h1>
          <span v-if="status" class="status">{{ status }}</span>
        </div>
        <WorkflowEditorActions v-if="selected" :busy="busy" :frozen="frozen" @show="show" @save="save" />
        <div v-else class="actions">
          <button type="button" class="button" data-action="import" @click="transfer = 'import'">
            {{ l.importTitle }}
          </button>
          <button type="button" class="button primary" @click="view.navigate({ type: 'workflows', create: true })">
            <AppIcon name="plus" />{{ t.workflows.newWorkflow }}
          </button>
        </div>
      </div>
      <p v-if="conflict" role="alert" class="conflict">
        {{ l.change }} <button class="button" @click="show('compare')">{{ l.compare }}</button>
      </p>
      <p v-else-if="alert" role="alert" class="notice">{{ alert }}</p>
    </header>
    <RunHistory v-if="!selected" />
    <WorkflowEditor
      v-if="selected"
      :key="editorKey"
      :definition="selected"
      :editable="!frozen"
      :active="editorActive"
      @change="store.edit"
    />
    <div v-else class="body">
      <p v-if="loading" role="status" class="notice">{{ l.loading }}</p>
      <p v-else-if="target?.definition" role="status" class="notice">{{ t.workflows.missing }} {{ error }}</p>
      <p v-for="problem of store.listing.problems" :key="problem.entry" class="notice">
        {{ problem.entry }} · {{ libraryError(problem, l) }}
      </p>
      <WorkflowLibrary
        :key="environmentPath"
        :items="store.listing.items"
        @open="go"
        @menu="menu"
        @create="show('create', $event)"
        @refresh="refresh"
      />
    </div>
    <WorkflowTransferDialog
      v-if="transfer"
      :mode="transfer"
      :environment="environmentPath"
      @close="transfer = undefined"
      @imported="imported"
    />
    <WorkflowActionDialog
      v-if="action"
      :key="action"
      :action="action"
      :example="example"
      :busy="busy"
      :error="error"
      @transfer="exportCurrent"
      @choose="show"
      @accept="accept"
      @submit="submit"
      @close="close"
    />
  </section>
</template>
<style scoped>
.identity {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  flex-wrap: wrap;
}
.status {
  color: var(--muted);
  font-size: var(--text-m);
}
.conflict {
  margin: 4px 0;
  color: var(--amber);
  display: flex;
  gap: 10px;
  align-items: center;
  flex-wrap: wrap;
}
</style>
