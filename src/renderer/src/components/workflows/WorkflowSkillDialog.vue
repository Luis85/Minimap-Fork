<script setup lang="ts">
/**
 * „Als Skill speichern …“, „Skill aktualisieren …“ und „Skill entfernen …“ (workflows/32, S10, S12, S15–S17): die
 * Ziele mit Zustand als Wort und Diff, die Sprache (vorbelegt mit der des Skills, sonst der App), Formfehler sperren, Hinweise nicht.
 * Ein abweichender Ordner wird nur mit „Ersetzen“ überschrieben. Geschrieben wird erst auf Klick.
 */
import { computed, nextTick, useTemplateRef, watch } from 'vue'
import type { Language } from '../../../../shared/i18n'
import { useMessages } from '../../composables/use-i18n'
import { useWorkflowSkillDialog } from '../../composables/use-workflow-skill-dialog'
import { confirmText, reasonText, skillFolderPath, type SkillMode } from '../../workflows/skill-dialog'
import AppIcon from '../ui/AppIcon.vue'
import ModalDialog from '../ui/ModalDialog.vue'
import WorkflowSkillLanguage from './WorkflowSkillLanguage.vue'
import WorkflowSkillTarget from './WorkflowSkillTarget.vue'

const props = defineProps<{
  mode: SkillMode
  id: string
  version: string
  name: string
  /** Die Sprache des eingerichteten Skills, wenn bekannt (S10). */
  initialLanguage?: Language | undefined
}>()
const emit = defineEmits<{ close: [] }>()
const t = useMessages()
const l = computed(() => t.value.workflows.skillDialog)
const dialog = useWorkflowSkillDialog(
  () => props,
  () => emit('close')
)
const { language, status, targets, selected, plan, loading, failed, busy, changed, failures, lost, toggle, submit } =
  dialog
const notice = computed(() => {
  if (loading.value && !status.value) return l.value.loading
  if (failed.value) return l.value.failed
  if (status.value && 'reason' in status.value)
    return status.value.reason === 'folder-not-open' ? l.value.notOpen : l.value.notPublished
  return ''
})
const danger = computed(() => props.mode === 'remove' || plan.value.replace)
const alerts = computed(() => [
  ...(lost.value ? [l.value.reasons['write-failed']] : []),
  ...failures.value.map((item) => {
    const target = targets.value.find((entry) => entry.target === item.target)
    const path = target ? skillFolderPath(target.target, target.folder) : item.target
    return path + ' · ' + reasonText(item.reason, l.value)
  })
])
const blocked = computed(() => !plan.value.ready || busy.value || loading.value)
const content = useTemplateRef('content')
const stop = watch(loading, async (now) => {
  if (now) return
  stop()
  await nextTick()
  content.value?.querySelector<HTMLElement>('[aria-pressed="true"], input:not(:disabled)')?.focus()
})
</script>
<template>
  <ModalDialog
    class="modal-dialog form-dialog workflow-skill"
    aria-labelledby="workflow-skill-title"
    :busy="busy"
    return-focus
    @close="emit('close')"
  >
    <form @submit.prevent="submit">
      <header class="dialog-heading">
        <div>
          <h1 id="workflow-skill-title">{{ l.titles[mode] }}</h1>
          <p class="subtitle">{{ name }} · {{ version }}</p>
        </div>
        <button class="button quiet close" type="button" :disabled="busy" :aria-label="l.close" @click="emit('close')">
          <AppIcon name="close" />
        </button>
      </header>
      <div ref="content" class="content">
        <WorkflowSkillLanguage v-if="mode !== 'remove'" v-model="language" :caption="l.language" :busy="busy" />
        <p v-if="notice" role="status" class="notice">{{ notice }}</p>
        <p v-if="changed" role="status" class="notice">{{ l.changed }}</p>
        <fieldset v-if="targets.length" class="targets" :aria-busy="loading">
          <legend class="caption">{{ l.targets }}</legend>
          <WorkflowSkillTarget
            v-for="target in targets"
            :key="target.target"
            :target="target"
            :mode="mode"
            :busy="busy"
            :checked="!!selected?.includes(target.target)"
            @toggle="toggle(target.target, $event)"
          />
        </fieldset>
        <ul v-if="alerts.length" role="alert" class="error">
          <li v-for="text in alerts" :key="text">{{ text }}</li>
        </ul>
      </div>
      <footer class="dialog-actions">
        <button class="button quiet" type="button" :disabled="busy" @click="emit('close')">{{ l.cancel }}</button>
        <button type="submit" class="button" :class="danger ? 'danger' : 'primary'" :disabled="blocked">
          {{ confirmText(mode, plan.replace, l) }}
        </button>
      </footer>
    </form>
  </ModalDialog>
</template>
<style scoped>
.workflow-skill {
  width: min(760px, calc(100vw - 32px));
}
form {
  display: flex;
  flex-direction: column;
  max-height: calc(100vh - 36px);
}
.subtitle {
  margin: 2px 0 0;
  color: var(--muted);
  overflow-wrap: anywhere;
}
.content {
  padding: 16px;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 14px;
  overflow: auto;
}
.segmented {
  display: inline-flex;
  align-self: flex-start;
}
.segmented button {
  min-height: 30px;
  padding: 0 14px;
}
.targets {
  margin: 0;
  padding: 0;
  border: 0;
  min-width: 0;
}
ul.error {
  margin: 0;
  padding-left: 18px;
}
</style>
