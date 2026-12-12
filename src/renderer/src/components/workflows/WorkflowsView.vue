<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useTemplateRef, watch } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useViewStore } from '../../stores/view'
import { useWorkflowDraftsStore } from '../../stores/workflow-drafts'
import AppIcon from '../ui/AppIcon.vue'

const props = defineProps<{ environmentPath: string }>()
defineEmits<{ back: [] }>()
const t = useMessages()
const view = useViewStore()
const drafts = useWorkflowDraftsStore()
const target = computed(() => (view.view.kind === 'workflows' ? view.view : undefined))
const entries = computed(() => drafts.list(props.environmentPath))
const selected = computed(() => entries.value.find((entry) => entry.id === target.value?.definition))
const name = ref('')
const heading = useTemplateRef('heading')
const input = useTemplateRef('input')

function create(): void {
  const title = name.value.trim()
  if (!title) return
  const definition = drafts.create(props.environmentPath, title)
  void view.navigate({ type: 'workflows', definition })
}

function focus(): void {
  const element = input.value ?? heading.value
  element?.focus({ preventScroll: true })
}

// Beim ersten Laden kommt die Seite erst nach dem Fokuswechsel des Rahmens.
onMounted(focus)
watch([target, () => props.environmentPath], async () => {
  name.value = ''
  await nextTick()
  focus()
})
</script>
<template>
  <section class="page has-back">
    <header>
      <button
        v-if="target?.create || selected"
        type="button"
        class="button quiet back-link"
        @click="view.navigate({ type: 'workflows' })"
      >
        <AppIcon name="back" />{{ t.workflows.title }}
      </button>
      <button v-else type="button" class="button quiet back-link" @click="$emit('back')">
        <AppIcon name="back" />{{ t.sessionDialogs.lists.grid }}
      </button>
      <div class="title-row">
        <h1 ref="heading" class="page-title" tabindex="-1">
          {{ target?.create ? t.workflows.newWorkflow : (selected?.name ?? t.workflows.title) }}
        </h1>
        <button
          v-if="!target?.create && !selected"
          type="button"
          class="button primary"
          @click="view.navigate({ type: 'workflows', create: true })"
        >
          <AppIcon name="plus" />{{ t.workflows.newWorkflow }}
        </button>
      </div>
    </header>
    <div class="body">
      <form v-if="target?.create" class="form-dialog" @submit.prevent="create">
        <label class="field">
          <span class="caption">{{ t.workflows.name }}</span>
          <input ref="input" v-model="name" required />
        </label>
        <p class="hint">{{ t.workflows.temporary }}</p>
        <button class="button primary" type="submit" :disabled="!name.trim()">{{ t.workflows.create }}</button>
      </form>
      <p v-else-if="selected" class="notice">{{ t.workflows.temporary }}</p>
      <template v-else>
        <p v-if="target?.definition !== undefined" role="status" class="notice">{{ t.workflows.missing }}</p>
        <p v-if="!entries.length" class="notice">{{ t.workflows.empty }}</p>
        <button
          v-for="entry in entries"
          :key="entry.id"
          type="button"
          class="button quiet draft"
          @click="view.navigate({ type: 'workflows', definition: entry.id })"
        >
          {{ entry.name }}
        </button>
      </template>
    </div>
  </section>
</template>
<style scoped>
form {
  display: grid;
  gap: 12px;
  max-width: 28rem;
}
form button {
  justify-self: start;
}
.draft {
  display: block;
  max-width: 100%;
  overflow-wrap: anywhere;
  white-space: normal;
  text-align: left;
}
</style>
