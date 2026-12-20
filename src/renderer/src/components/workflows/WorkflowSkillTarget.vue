<script setup lang="ts">
/**
 * Ein Ziel im Dialog „Als Skill speichern …“ (workflows/32, S12, S16, S17): Ordner, Zustand als Wort, Formfehler
 * und Hinweise, der Diff je Datei oder beim Entfernen, was wegfällt. Ein fremder Ordner steht da, lässt sich aber
 * nicht wählen.
 */
import { computed } from 'vue'
import type { SkillTargetStatus } from '../../../../shared/workflows/skill'
import { useMessages } from '../../composables/use-i18n'
import {
  errorText,
  hintText,
  renamesFolder,
  skillFolderPath,
  stateWords,
  targetLocked,
  type SkillMode
} from '../../workflows/skill-dialog'
import DiffBody from '../ui/DiffBody.vue'

const props = defineProps<{ target: SkillTargetStatus; mode: SkillMode; checked: boolean; busy: boolean }>()
defineEmits<{ toggle: [on: boolean] }>()
const t = useMessages()
const l = computed(() => t.value.workflows.skillDialog)
const path = computed(() => skillFolderPath(props.target.target, props.target.folder))
const locked = computed(() => targetLocked(props.target, props.mode))
const rename = computed(() => (renamesFolder(props.target) ? props.target.rename : null))
const changes = computed(() => rename.value?.changes ?? props.target.changes)
const writing = computed(() => props.mode !== 'remove' && !locked.value)
</script>
<template>
  <div class="skill-target" role="group" :aria-label="path" :data-target="target.target">
    <div class="head">
      <label class="pick">
        <input type="checkbox" :checked="checked" :disabled="locked || busy" @change="$emit('toggle', !checked)" />
        <code>{{ path }}</code>
      </label>
      <span class="state" :class="target.status.state">{{ stateWords(target.status, l) }}</span>
    </div>
    <p v-if="writing && rename" class="rename">
      <code>{{ l.renameTo(skillFolderPath(target.target, rename.folder)) }}</code>
    </p>
    <div v-if="writing && target.errors.length" class="findings error">
      <strong>{{ l.errors }}</strong>
      <ul>
        <li v-for="(error, i) in target.errors" :key="i">{{ errorText(error, l) }}</li>
      </ul>
    </div>
    <div v-if="writing && target.hints.length" class="findings">
      <strong>{{ l.hints }}</strong>
      <ul>
        <li v-for="(hint, i) in target.hints" :key="i">{{ hintText(hint, l) }}</li>
      </ul>
    </div>
    <template v-if="writing">
      <p v-if="!changes.length" class="quiet">{{ l.noChanges }}</p>
      <div v-for="change in changes" :key="change.path" class="file">
        <p class="file-name"><code>{{ change.path }}</code> <span>{{ l.changes[change.change] }}</span></p>
        <DiffBody
          :label="l.diff(change.path)"
          :view="change.diff"
          :truncated="false"
          :failure="undefined"
          :words="{ binary: '', empty: l.noChanges, truncated: '' }"
          wrap
        />
      </div>
    </template>
    <div v-else-if="mode === 'remove' && !locked" class="findings">
      <strong>{{ l.removes }}</strong>
      <ul>
        <li v-for="file in target.removes" :key="file">
          <code>{{ file }}</code>
        </li>
      </ul>
    </div>
  </div>
</template>
<style scoped>
.skill-target {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 0 14px;
  border-bottom: 1px solid var(--line);
}
.head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 4px 12px;
}
.pick {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
code {
  font: var(--text-s) var(--mono);
  overflow-wrap: anywhere;
}
.pick code {
  color: var(--text);
  font-weight: 600;
}
.state,
.quiet,
.rename,
.file-name span {
  color: var(--muted);
}
/* „abweichend“ wartet auf den Nutzer, ist aber kein Fehler: Text statt Grau, ohne Farbe (wie MCP-Server). */
.state.modified {
  color: var(--text);
  font-weight: 600;
}
.rename,
.quiet,
.file-name {
  margin: 0;
}
.findings ul {
  margin: 4px 0 0;
  padding-left: 18px;
}
.file .diff {
  max-height: min(320px, 40vh);
}
</style>
