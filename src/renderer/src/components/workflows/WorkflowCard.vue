<script setup lang="ts">
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import type { Entry } from '../../workflows/library'
import type { SkillRowWord } from '../../workflows/skill-dialog'
import AppIcon from '../ui/AppIcon.vue'
import WorkflowPreview from './WorkflowPreview.vue'
const props = defineProps<{
  entry: Entry
  templates: boolean
  layout: 'gallery' | 'list'
  /** Der Zustand des Skills, nur an der neuesten veröffentlichten Fassung (workflows/32). */
  skill?: SkillRowWord | undefined
}>()
defineEmits<{ open: []; menu: [file: string] }>()
const t = useMessages()
const l = computed(() => t.value.workflows.library)
const s = computed(() => t.value.workflows.skillDialog)
const state = computed(() => {
  if (props.entry.archived) return l.value.archived
  if (props.entry.version) return l.value.published + ' · ' + props.entry.version
  return l.value.draft
})
function taskCount(entry: Entry) {
  return entry.preview.nodes.filter((n) => !['start', 'end', 'parallel', 'exclusive'].includes(n.kind)).length
}
</script>
<template>
  <article class="entry" :class="{ list: layout === 'list' }">
    <button class="entry-open" :title="entry.name" @click="$emit('open')">
      <WorkflowPreview v-if="layout === 'gallery'" :preview="entry.preview" />
      <span class="caption"
        ><strong>{{ entry.name }}</strong>
        <span class="meta">
          <span v-if="!templates">{{ state }}</span>
          <span v-if="skill && !templates" class="skill" :class="skill">{{ s.row }} · {{ s.states[skill] }}</span>
          <span>{{ l.tasks(taskCount(entry)) }}</span>
        </span>
      </span>
    </button>
    <button
      v-if="!templates"
      class="button quiet more"
      :aria-label="l.more + ' · ' + entry.name + (entry.version ? ' · ' + entry.version : '')"
      :title="l.more"
      @click="$emit('menu', entry.file)"
    >
      <AppIcon name="more" />
    </button>
  </article>
</template>
<style scoped>
.entry {
  position: relative;
  min-width: 0;
}
.entry-open {
  width: 100%;
  display: block;
  padding: 0;
  text-align: left;
  color: inherit;
  cursor: pointer;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-l);
  overflow: hidden;
}
.entry-open:hover,
.entry:focus-within .entry-open {
  border-color: var(--line-accent);
}
.caption {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 13px 46px 14px 14px;
}
.caption strong {
  font-size: var(--text-l);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.meta {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  color: var(--muted);
  font-size: var(--text-m);
  overflow-wrap: anywhere;
}
.skill.modified {
  color: var(--text);
  font-weight: 600;
}
.more {
  position: absolute;
  right: 6px;
  bottom: 22px;
  padding: 6px;
}
.list .entry-open {
  border-radius: 0;
  border: 0;
  border-bottom: 1px solid var(--line);
  background: transparent;
}
.list .entry-open:hover {
  background: var(--hover);
}
.list .caption {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
}
.list .more {
  top: 50%;
  bottom: auto;
  transform: translateY(-50%);
}
</style>
