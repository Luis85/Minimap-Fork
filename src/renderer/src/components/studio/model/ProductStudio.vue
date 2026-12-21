<script setup lang="ts">
import { computed, defineAsyncComponent, reactive, ref } from 'vue'
import { useProductMessages } from '../../../composables/use-product-messages'
import { useProductDocument } from '../../../composables/use-product-document'
import { useStudioAnchoringStore } from '../../../stores/studio-anchoring'
import type { ModelEntry } from '../../../studio/model-library'
import ModelLibrary from './ModelLibrary.vue'

const RuleVariants = defineAsyncComponent(() => import('./RuleVariants.vue'))
const WorkflowModel = defineAsyncComponent(() => import('./WorkflowModel.vue'))
const ObjectEditor = defineAsyncComponent(() => import('./ObjectEditor.vue'))
const IdeaModel = defineAsyncComponent(() => import('./IdeaModel.vue'))
const props = defineProps<{ environment?: string | undefined }>()
const emit = defineEmits<{ close: [] }>()
const t = useProductMessages()
const {
  base,
  draft,
  revision,
  dirty,
  busy,
  ready,
  reason,
  past,
  future,
  load,
  edit,
  move,
  save,
  apply,
  undoAllowed,
  undoProposal,
  select
} = useProductDocument(props.environment)
const pages = ['library', 'idea', 'objects', 'rules', 'workflows'] as const
type Page = (typeof pages)[number]
const page = ref<Page>('library')
const visited = reactive(new Set<Page>(['library']))
const objectId = ref<string>()
const leaving = ref(false)
const workflow = ref({ busy: false, dirty: false })
const graphDirty = ref(false)
const group = ref<string>()
const unsaved = computed(() => dirty.value || graphDirty.value || workflow.value.dirty)
const status = computed(() => {
  if (reason.value) return t.value[reason.value]
  if (!props.environment) return t.value.example
  if (busy.value) return ready.value ? t.value.saving : t.value.loading
  if (unsaved.value) return t.value.dirty
  return revision.value ? t.value.saved + ' · ' + t.value.version + ' ' + revision.value : t.value.unsaved
})
function show(name: Page) {
  visited.add(name)
  page.value = name
}
function open(entry: ModelEntry) {
  if (entry.page === 'rules') group.value = entry.group
  if (entry.type) objectId.value = entry.type
  if (entry.page) show(entry.page)
}
async function activate(copy: boolean) {
  if (await select(copy)) await useStudioAnchoringStore().search()
}
function close() {
  if (unsaved.value) leaving.value = true
  else emit('close')
}
</script>
<template>
  <section class="product" :aria-label="t.title">
    <header class="heading">
      <button class="button" type="button" @click="close" :disabled="busy || workflow.busy">← {{ t.close }}</button>
      <div class="save-tools">
        <span v-if="!reason" role="status">{{ status }}</span>
        <button v-if="past.length" class="button" type="button" :disabled="busy" @click="move('undo')">
          {{ t.undo }}
        </button>
        <button v-if="future.length" class="button" type="button" :disabled="busy" @click="move('redo')">
          {{ t.redo }}
        </button>
        <button
          v-if="environment"
          class="button primary"
          type="button"
          :disabled="!dirty || busy || !ready || reason === 'conflict'"
          @click="save"
        >
          {{ t.save }}
        </button>
      </div>
    </header>
    <div class="content">
      <h2>{{ t.title }}</h2>
      <nav :aria-label="t.title">
        <button
          v-for="name in pages"
          :key="name"
          type="button"
          :aria-current="page === name ? 'page' : undefined"
          @click="show(name)"
        >
          {{ t[name] }}
        </button>
      </nav>
      <div v-if="leaving" class="notice" role="alert">
        <strong>{{ t.leave }}</strong>
        <button type="button" class="button" @click="leaving = false">{{ t.stay }}</button>
        <button type="button" class="button" @click="emit('close')">{{ t.discard }}</button>
      </div>
      <div v-if="reason" class="notice" role="alert">
        <span>{{ status }}</span>
        <button type="button" class="button" :disabled="busy" @click="load">{{ t.reload }}</button>
      </div>
      <div v-if="ready" :inert="busy || leaving" class="pane">
        <ModelLibrary
          v-show="page === 'library'"
          :model="draft"
          :revision="revision"
          :environment="environment"
          @open="open"
        />
        <IdeaModel
          v-if="visited.has('idea')"
          v-show="page === 'idea'"
          :model="draft"
          :revision="revision"
          :environment="environment"
          @apply="apply"
          :undo-allowed="undoAllowed"
          @undo="undoProposal"
        />
        <ObjectEditor
          v-if="visited.has('objects')"
          v-show="page === 'objects'"
          :environment="environment"
          :model="draft.objects"
          :selected="objectId"
          @change="(objects) => edit({ ...draft, objects })"
          @select="(id) => (objectId = id)"
        />
        <RuleVariants
          v-if="visited.has('rules')"
          v-show="page === 'rules'"
          :model="draft"
          :active="base.active"
          :dirty="dirty"
          :open-group="group"
          @dirty="(value) => (graphDirty = value)"
          @blocked="group = undefined"
          :environment="environment"
          @edit="(value) => edit(value, 'copy')"
          @select="activate"
        />
        <WorkflowModel
          v-if="visited.has('workflows')"
          v-show="page === 'workflows'"
          :environment="environment"
          @state="(value) => (workflow = value)"
        />
      </div>
    </div>
  </section>
</template>
<style scoped>
.product {
  flex: 1;
  min-width: 0;
  min-height: 0;
  overflow: auto;
  container-type: inline-size;
  color: var(--text);
  font-size: var(--text-m);
}
.heading,
.save-tools,
.notice,
nav {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.heading {
  justify-content: space-between;
  padding: 10px 16px;
  border-bottom: 1px solid var(--line);
  background: var(--sidebar);
}
.save-tools span {
  font-size: var(--text-s);
  color: var(--muted);
}
.content {
  max-width: 1220px;
  margin: auto;
  padding: clamp(16px, 4cqi, 40px);
}
h2 {
  font-size: 1.55rem;
  font-weight: 650;
  margin: 0 0 16px;
}
nav {
  border-bottom: 1px solid var(--line);
  gap: clamp(8px, 2.4cqi, 26px);
  margin-bottom: 24px;
}
nav button {
  cursor: pointer;
  color: var(--muted);
  background: none;
  border: 0;
  border-bottom: 2px solid transparent;
  padding: 8px 2px 10px;
  font: inherit;
}
nav button:hover,
nav button[aria-current] {
  color: var(--text);
}
nav button[aria-current] {
  border-color: var(--accent);
  font-weight: 600;
}
.notice {
  margin: 12px 0;
  padding: 12px;
  background: var(--inset);
  border-radius: var(--radius-m);
}
.pane :deep(:is(input:not([type='checkbox'], [type='radio'], [type='range']), select, textarea)) {
  min-width: 0;
  max-width: 100%;
  padding: 7px 9px;
  border-radius: var(--radius-m);
  border: 1px solid var(--field-line);
  background: var(--inset);
  color: var(--text);
  font: inherit;
}
</style>
