<script setup lang="ts">
import { computed, ref, nextTick, onMounted, useTemplateRef, watch } from 'vue'
import { useWorkflowLibrary } from '../../composables/use-workflow-library'
import { useMessages } from '../../composables/use-i18n'
import WorkflowHeading from './WorkflowHeading.vue'
import { libraryError } from '../../workflows/library'
import WorkflowLibrary from './WorkflowLibrary.vue'
import RunMonitor from './monitor/RunMonitor.vue'
import RunHistory from './monitor/RunHistory.vue'
import WorkflowEditor from './WorkflowEditor.vue'
import WorkflowTransferDialog from './transfer/WorkflowTransferDialog.vue'
import WorkflowActionDialog from './WorkflowActionDialog.vue'

const props = defineProps<{ environmentPath: string }>()
const emit = defineEmits<{ back: [] }>()
const t = useMessages()
const l = computed(() => t.value.workflows.library)
const library = useWorkflowLibrary(() => props.environmentPath)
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
  show,
  close,
  submit,
  go,
  menu,
  refresh,
  accept
} = library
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
const heading = useTemplateRef('pageHeader')
function focus() {
  if (!action.value) heading.value?.focus()
}
onMounted(focus)
watch([target, selected], async ([next, doc], [previous, before]) => {
  if (next === previous && doc?.id === before?.id) return
  await nextTick()
  focus()
})
const editorKey = computed(() => store.base?.file ?? '')
function back() {
  if (selected.value) void go()
  else emit('back')
}
</script>
<template>
  <RunMonitor v-if="target?.run" :key="target.run" :run-id="target.run" active @close="go()" />
  <section v-else class="page has-back workflows">
    <WorkflowHeading ref="pageHeader" :library="library" @back="back" @import="transfer = 'import'" />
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
