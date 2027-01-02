<script setup lang="ts">
/** Der Editor: links Beschreibung und Anleitung (echter Markdown-Editor), rechts was dazu gehört (SkillSeite.vue). */
import { computed, ref } from 'vue'
import AppIcon from '@src/renderer/src/components/ui/AppIcon.vue'
import ContextMenu from '@src/renderer/src/components/ui/ContextMenu.vue'
import MarkdownEditor from '@src/renderer/src/components/preview/MarkdownEditor.vue'
import { agentWords, foldersOf, isDiverging, openNotes, useModel } from './modell'
import { skillMenu } from './menue'
import SkillSeite from './SkillSeite.vue'

const model = useModel()
const { draft, readOnly, dirty, saved } = model
const skill = computed(() => model.skill.value!)
const menu = ref<{ x: number; y: number }>()
/** Im schmalen Hauptbereich zeigt der Editor eine der beiden Spalten. */
const side = ref(false)
const origin = computed(() => ({ project: 'Projekt', personal: 'Persönlich', workflow: 'Aus Workflow' })[skill.value.place])
const agents = computed(() => foldersOf(skill.value).map((folder) => agentWords[folder]).join(', '))
const status = computed(() => {
  if (readOnly.value) return 'Nur lesen'
  if (dirty.value) return 'Nicht gespeichert'
  return saved.value.length ? 'Gespeichert: ' + saved.value.join(', ') : ''
})
function openMenu(event: MouseEvent) {
  const box = (event.currentTarget as HTMLElement).getBoundingClientRect()
  menu.value = { x: box.right - 200, y: box.bottom + 4 }
}
function onKey(event: KeyboardEvent) {
  if (event.key !== 's' || !(event.metaKey || event.ctrlKey)) return
  event.preventDefault()
  model.save()
}
</script>
<template>
  <section class="skill-editor" aria-labelledby="skill-title" @keydown="onKey">
    <header>
      <div class="title-row">
        <div class="title">
          <h1 id="skill-title" class="page-title">{{ skill.name }}{{ dirty ? ' *' : '' }}</h1>
          <p>
            {{ origin }} · {{ agents }}<template v-if="status"> · <span role="status">{{ status }}</span></template>
          </p>
        </div>
        <div class="actions">
          <template v-if="skill.place === 'workflow'">
            <button class="button">Workflow öffnen</button>
            <button class="button" @click="model.dialog.value = { kind: 'detach', id: skill.id }">Vom Workflow lösen …</button>
          </template>
          <button v-else class="button" aria-label="Mehr" title="Mehr" @click="openMenu"><AppIcon name="more" /></button>
          <button v-if="!readOnly" class="button primary" :disabled="!dirty" @click="model.save()">Speichern</button>
        </div>
      </div>
      <p v-if="isDiverging(skill)" class="diverging" role="status">
        <strong>Abweichend</strong>
        <button class="button small" @click="model.dialog.value = { kind: 'compare', id: skill.id }">Vergleichen …</button>
      </p>
      <div class="segmented switch" role="group" aria-label="Ansicht">
        <button :aria-pressed="!side" @click="side = false">Anleitung</button>
        <button :aria-pressed="side" @click="side = true">Notizen und Rechte {{ openNotes(skill).length || '' }}</button>
      </div>
    </header>
    <div class="columns" :class="{ side }">
      <div class="writing">
        <label class="description">
          <span>Beschreibung</span>
          <textarea v-model="draft.description" rows="2" :readonly="readOnly"></textarea>
        </label>
        <div class="text-head">
          <span>Anleitung</span>
          <button v-if="!readOnly" class="button small" @click="model.dialog.value = { kind: 'reference' }">
            <AppIcon name="link" />Verweis einfügen
          </button>
        </div>
        <div class="text">
          <MarkdownEditor
            :text="draft.text"
            :editable="!readOnly"
            @input="draft.text = $event"
            @cursor="draft.line = $event.line"
          />
        </div>
      </div>
      <SkillSeite class="details" />
    </div>
    <ContextMenu
      v-if="menu"
      :items="skillMenu(skill, model)"
      :x="menu.x"
      :y="menu.y"
      :label="skill.name"
      @close="menu = undefined"
    />
  </section>
</template>
<style scoped>
.skill-editor {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
}
header {
  padding: 14px var(--page-inline) 12px;
  border-bottom: 1px solid var(--line);
}
.title-row,
.actions,
.text-head,
.diverging {
  display: flex;
  align-items: center;
  gap: 8px;
}
.title-row {
  justify-content: space-between;
  gap: 16px;
}
.title {
  min-width: 0;
}
.title h1 {
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.title p {
  margin: 4px 0 0;
  color: var(--muted);
  font-size: var(--text-m);
  overflow-wrap: anywhere;
}
.actions {
  flex-shrink: 0;
}
.diverging {
  flex-wrap: wrap;
  margin: 12px 0 0;
  padding: 8px 12px;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-m);
}
.diverging .button {
  margin-left: auto;
}
.switch {
  display: none;
  width: max-content;
  margin-top: 12px;
}
.columns {
  display: grid;
  flex: 1;
  grid-template-columns: minmax(0, 1fr) 340px;
  min-height: 0;
}
.writing {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  padding: 14px 16px 0 var(--page-inline);
}
.description {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.description span,
.text-head {
  color: var(--muted);
  font-size: var(--text-s);
  font-weight: 600;
}
.description textarea {
  font: inherit;
  resize: vertical;
}
.text-head {
  justify-content: space-between;
  min-height: 28px;
  margin: 12px 0 6px;
}
.text {
  flex: 1;
  min-height: 0;
  background: var(--inset);
  border: 1px solid var(--line);
  border-bottom: 0;
  border-radius: var(--radius-m) var(--radius-m) 0 0;
  overflow: hidden;
}
.details {
  border-left: 1px solid var(--line);
}
/* Notizen bleiben neben dem Text, solange es geht: Sie sind der Anlass der Änderung. */
@container (max-width: 860px) {
  .columns {
    grid-template-columns: minmax(0, 1fr) 272px;
  }
}
@container (max-width: 680px) {
  .switch {
    display: flex;
  }
  .columns {
    grid-template-columns: minmax(0, 1fr);
  }
  .columns:not(.side) .details,
  .columns.side .writing {
    display: none;
  }
  .details {
    border-left: 0;
  }
  .writing {
    padding-right: var(--page-inline);
  }
}
</style>
