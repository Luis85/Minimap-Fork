<script setup lang="ts">
/** Der Hauptbereich mit Übersicht, Editor oder Session; der Zustand aus dem Panel stellt Ansicht und Dialog ein. */
import { watch } from 'vue'
import { useClickdummy } from '@clickdummy/kit'
import { useModel } from './modell'
import SkillListe from './SkillListe.vue'
import SkillEditor from './SkillEditor.vue'
import SkillLeiste from './SkillLeiste.vue'
import SessionStand from './SessionStand.vue'
import SkillDialoge from './SkillDialoge.vue'

const model = useModel()
const { state } = useClickdummy()
const { view } = model

const steps: Record<string, () => void> = {
  uebersicht: () => (view.value = 'list'),
  'braucht-arbeit': () => {
    view.value = 'list'
    model.onlyWork.value = true
  },
  neu: () => {
    view.value = 'list'
    model.dialog.value = { kind: 'new', id: '' }
  },
  editor: () => model.open('release-notes'),
  verweis: () => {
    model.open('release-notes')
    model.dialog.value = { kind: 'reference' }
  },
  freigabe: () => {
    model.open('release-notes')
    model.dialog.value = { kind: 'grant' }
  },
  vorschau: () => {
    model.open('release-notes')
    model.draft.grants.push('Bash(git tag:*)')
    model.dialog.value = { kind: 'preview' }
  },
  abweichend: () => {
    model.open('api-doku')
    model.dialog.value = { kind: 'compare', id: 'api-doku' }
  },
  'aus-workflow': () => model.open('pr-pruefen'),
  loeschen: () => {
    model.open('release-notes')
    model.dialog.value = { kind: 'delete', id: 'release-notes' }
  },
  session: () => (view.value = 'session'),
  notiz: () => {
    view.value = 'session'
    model.dialog.value = { kind: 'note' }
  }
}
watch(
  state,
  (name) => {
    model.dialog.value = undefined
    model.onlyWork.value = false
    steps[name]?.()
  },
  { immediate: true }
)
</script>
<template>
  <div class="window">
  <SkillLeiste />
  <main class="stage">
    <SkillEditor v-if="view === 'editor' && model.skill.value" :key="model.skill.value.id" />
    <SessionStand v-else-if="view === 'session'" />
    <SkillListe v-else />
  </main>
  </div>
  <SkillDialoge />
</template>
<style scoped>
.window {
  display: flex;
  height: 100vh;
}
.stage {
  flex: 1;
  display: flex;
  flex-direction: column;
  height: 100vh;
  min-width: 0;
  container-type: inline-size;
}
</style>
