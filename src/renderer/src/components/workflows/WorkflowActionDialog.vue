<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useWorkflowsStore } from '../../stores/workflows'
import { libraryTemplates, workflowFile, type LibraryAction } from '../../workflows/library'
import { validateWorkflow } from '../../../../shared/workflows/validation'
import type { WorkflowDefinition } from '../../../../shared/workflows/model'
import ModalDialog from '../ui/ModalDialog.vue'
import AppIcon from '../ui/AppIcon.vue'
import WorkflowComparison from './WorkflowComparison.vue'

const props = defineProps<{ action: LibraryAction; example?: string | undefined; error: string; busy: boolean }>()
const emit = defineEmits<{
  close: []
  submit: [name: string, example: string]
  choose: [action: LibraryAction]
  accept: []
}>()
const store = useWorkflowsStore()
const t = useMessages()
const l = computed(() => t.value.workflows.library)
const doc = computed(() => store.draft)
const archived = computed(() => doc.value?.settings?.['archived'] === true)
const title = computed(() => {
  if (props.action === 'create') return t.value.workflows.newWorkflow
  if (props.action === 'menu') return doc.value?.name || l.value.menu
  if (props.action === 'archive' && archived.value) return l.value.unarchive
  return l.value[props.action]
})
const examples = computed(() => libraryTemplates(l.value))
const example = ref(props.example ?? '')
const versions = computed(() =>
  store.listing.items.filter((i) => i.id === doc.value?.id && i.file !== store.base?.file)
)
const target = ref(versions.value[0]?.file ?? '')
const other = shallowRef<WorkflowDefinition>()
const unavailable = ref(false)
const sourceName = doc.value?.name ?? ''
const name = ref(initialName())
const input = useTemplateRef('input')
const blocked = computed(() =>
  props.action === 'publish' && doc.value
    ? validateWorkflow(doc.value).findings.filter((f) => f.severity === 'error')
    : []
)
const named = computed(() => ['create', 'copy', 'rename', 'restore'].includes(props.action))
const invalid = computed(() => {
  if (named.value) return !workflowFile(name.value)
  if (props.action === 'publish') return !/^\S+$/.test(name.value.trim()) || blocked.value.length > 0
  return false
})
const menu = computed<LibraryAction[]>(() => {
  if (store.conflict) return ['compare']
  if (doc.value?.version) return ['restore', 'compare', 'copy']
  return ['rename', 'copy', 'compare', 'archive', 'remove']
})
function initialName() {
  switch (props.action) {
    case 'create':
      return examples.value.find((d) => d.id === example.value)?.name ?? ''
    case 'publish':
      return 'v' + (versions.value.length + 1)
    case 'rename':
      return sourceName
    default:
      return sourceName + ' ' + l.value.copySuffix
  }
}
watch(example, () => {
  name.value = initialName()
})
watch(
  target,
  async (file, _, onCleanup) => {
    if (props.action !== 'compare') return
    const external = store.conflict?.external
    if (external) {
      if (!('reason' in external)) other.value = external.definition
      else unavailable.value = true
      return
    }
    other.value = undefined
    if (!file) return
    let current = true
    onCleanup(() => {
      current = false
    })
    unavailable.value = false
    try {
      const result = await store.peek(file)
      if (!current) return
      if ('reason' in result) unavailable.value = true
      else other.value = result.definition
    } catch {
      if (current) unavailable.value = true
    }
  },
  { immediate: true }
)
onMounted(() => {
  input.value?.focus()
  input.value?.select()
})
</script>
<template>
  <ModalDialog
    class="modal-dialog form-dialog workflow-action"
    :class="{ wide: action === 'compare' }"
    aria-labelledby="workflow-action-title"
    :busy="busy"
    return-focus
    @close="emit('close')"
  >
    <form @submit.prevent="!busy && !invalid && emit('submit', name.trim(), example)">
      <header class="dialog-heading">
        <h1 id="workflow-action-title">{{ title }}</h1>
        <button
          class="button quiet close"
          type="button"
          :disabled="busy"
          :aria-label="t.workflows.canvas.close"
          @click="emit('close')"
        >
          <AppIcon name="close" />
        </button>
      </header>
      <div class="content">
        <div v-if="action === 'menu'" class="choices">
          <button
            v-for="item in menu"
            :key="item"
            type="button"
            class="button"
            :data-action="item"
            :disabled="busy || (item === 'compare' && !versions.length && !store.conflict)"
            @click="emit('choose', item)"
          >
            {{ item === 'create' ? t.workflows.create : item === 'archive' && archived ? l.unarchive : l[item] }}
          </button>
        </div>
        <template v-else-if="action === 'compare' && doc">
          <label v-if="!store.conflict" class="field"
            ><span class="caption">{{ l.target }}</span>
            <select v-model="target">
              <option v-for="item in versions" :key="item.file" :value="item.file">
                {{ item.name }} · {{ item.version || l.draft }}
              </option>
            </select>
          </label>
          <WorkflowComparison v-if="other" :source="doc" :target="other" :external="!!store.conflict" />
          <p v-else role="status">{{ unavailable ? t.workflows.missing : l.loading }}</p>
        </template>
        <template v-else>
          <label v-if="action === 'create'" class="field"
            ><span class="caption">{{ l.template }}</span>
            <select v-model="example">
              <option value="">{{ l.blank }}</option>
              <option v-for="item in examples" :key="item.id" :value="item.id">{{ item.name }}</option>
            </select>
          </label>
          <template v-if="action === 'publish'">
            <strong>{{ doc?.name }} · {{ versions.at(-1)?.version || l.draft }} → {{ name }}</strong>
            <p class="hint">{{ l.publishHint }}</p>
            <p v-if="blocked.length" class="error">{{ l.blocked }}</p>
            <ul v-if="blocked.length">
              <li v-for="issue in blocked" :key="issue.elementId + issue.code">
                {{ t.workflows.canvas.findings[issue.code] }} · {{ issue.elementId }}
              </li>
            </ul>
          </template>
          <label v-if="named || action === 'publish'" class="field">
            <span class="caption">{{ named ? t.workflows.name : l.target }}</span>
            <input ref="input" v-model="name" required maxlength="200" />
            <small v-if="named && name.trim()" :class="{ error: invalid }">{{
              workflowFile(name) || l.invalidName
            }}</small>
          </label>
          <template v-else><strong>{{ doc?.name }}</strong><span class="path">{{ store.base?.file }}</span></template>
          <p v-if="action === 'remove'" class="hint">{{ l.deleteHint }}</p>
        </template>
        <p v-if="error" role="alert" class="error">{{ error }}</p>
      </div>
      <footer class="dialog-actions">
        <button class="button quiet" type="button" :disabled="busy" @click="emit('close')">{{ l.cancel }}</button>
        <button
          v-if="action === 'compare' && other && store.conflict"
          class="button"
          type="button"
          @click="emit('accept')"
        >
          {{ l.accept }}
        </button>
        <button
          v-else-if="action !== 'menu' && action !== 'compare'"
          type="submit"
          class="button"
          :class="action === 'remove' ? 'danger' : 'primary'"
          :disabled="invalid || busy"
        >
          {{ action === 'create' ? t.workflows.create : title }}
        </button>
      </footer>
    </form>
  </ModalDialog>
</template>
<style scoped>
.workflow-action {
  width: min(440px, calc(100vw - 32px));
}
.workflow-action.wide {
  width: min(880px, calc(100vw - 32px));
}
form {
  display: flex;
  flex-direction: column;
  max-height: calc(100vh - 36px);
}
.dialog-heading h1 {
  overflow-wrap: anywhere;
}
.content {
  padding: 16px;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 14px;
  overflow: auto;
  overflow-wrap: anywhere;
}
.choices {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 8px;
}
.choices .button {
  white-space: normal;
}
</style>
