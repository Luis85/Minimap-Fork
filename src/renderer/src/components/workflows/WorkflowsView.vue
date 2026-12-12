<script setup lang="ts">
import { computed, nextTick, onMounted, useTemplateRef, watch } from 'vue'
import { useWorkflowLibrary } from '../../composables/use-workflow-library'
import { useMessages } from '../../composables/use-i18n'
import { useViewStore } from '../../stores/view'
import { libraryError } from '../../workflows/library'
import AppIcon from '../ui/AppIcon.vue'
import WorkflowLibrary from './WorkflowLibrary.vue'
import WorkflowEditor from './WorkflowEditor.vue'
import WorkflowActionDialog from './WorkflowActionDialog.vue'

const props = defineProps<{ environmentPath: string }>()
defineEmits<{ back: [] }>()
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
</script>
<template>
  <section class="page has-back workflows">
    <header>
      <button class="button quiet back-link" type="button" @click="selected ? go() : $emit('back')">
        <AppIcon name="back" />{{ selected ? t.workflows.title : t.sessionDialogs.lists.grid }}
      </button>
      <div class="title-row">
        <div class="identity">
          <h1 ref="heading" class="page-title" tabindex="-1">{{ selected?.name || t.workflows.title }}</h1>
          <span v-if="selected" class="status">{{
            selected.version || (archived ? l.archived : store.dirty ? l.dirty : l.draft)
          }}</span>
        </div>
        <div v-if="selected" class="actions">
          <button
            v-if="!frozen"
            class="button"
            type="button"
            data-action="save"
            :disabled="!store.dirty || busy || !!store.conflict"
            @click="save"
          >
            <AppIcon name="save" />{{ l.save }}
          </button>
          <button
            v-if="!frozen"
            class="button primary"
            type="button"
            data-action="publish"
            :disabled="store.dirty || busy || !!store.conflict"
            @click="show('publish')"
          >
            {{ l.publish }}
          </button>
          <button
            v-else-if="selected.version"
            class="button primary"
            type="button"
            :disabled="busy"
            @click="show('restore')"
          >
            {{ l.restore }}
          </button>
          <button
            class="button"
            type="button"
            :aria-label="l.more"
            :title="l.more"
            :disabled="busy || store.dirty"
            @click="show('menu')"
          >
            <AppIcon name="more" />
          </button>
        </div>
        <button v-else type="button" class="button primary" @click="view.navigate({ type: 'workflows', create: true })">
          <AppIcon name="plus" />{{ t.workflows.newWorkflow }}
        </button>
      </div>
      <p v-if="selected && store.conflict" role="alert" class="conflict">
        {{ l.change }} <button class="button" @click="show('compare')">{{ l.compare }}</button>
      </p>
      <p v-else-if="error && !action && !target?.definition" role="alert" class="notice">{{ error }}</p>
      <p v-else-if="selected && error && !action" role="alert" class="notice">{{ error }}</p>
    </header>
    <WorkflowEditor
      v-if="selected"
      :key="store.base?.file ?? selected.id"
      :definition="selected"
      :editable="!frozen"
      :active="!action"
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
    <WorkflowActionDialog
      v-if="action"
      :key="action"
      :action="action"
      :example="example"
      :busy="busy"
      :error="error"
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
