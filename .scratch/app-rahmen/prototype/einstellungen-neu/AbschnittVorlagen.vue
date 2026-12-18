<script setup lang="ts">
/**
 * Abschnitt „Workflow › Vorlagen“ (app-rahmen/83, Entscheidung 11): der Reiter „Vorlagen“ des Dialogs auf der Seite.
 * Eine geänderte Vorlage schreibt sich kurz nach der letzten Eingabe in ihre Datei, beim Verlassen sofort
 * (Entscheidung 4). Eine eingebaute Vorlage wird dabei zur eigenen Datei, nur sie (Critique Runde 2, F2).
 */
import { onMounted, useTemplateRef, watch } from 'vue'
import ConfigTemplatesTab from '@src/renderer/src/components/workflow/ConfigTemplatesTab.vue'
import '@src/renderer/src/components/workflow/config-sections.css'
import { useSaveSoon } from './speichern'
import { withoutTooltips } from './tooltips'

const panel = useTemplateRef<InstanceType<typeof ConfigTemplatesTab>>('panel')
const box = useTemplateRef<HTMLElement>('box')

const saver = useSaveSoon(() => {
  const one = panel.value
  if (one?.dirty && one.canSave && !one.busy) void one.save()
})
watch(
  () => panel.value?.dirty,
  (dirty) => dirty && saver.soon()
)
onMounted(() => withoutTooltips(box.value))
</script>

<template>
  <div ref="box" class="config-sections workflow-config settings-templates" data-setting="templates">
    <ConfigTemplatesTab ref="panel" />
  </div>
</template>
