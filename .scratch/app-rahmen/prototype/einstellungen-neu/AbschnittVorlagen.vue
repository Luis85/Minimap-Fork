<script setup lang="ts">
/**
 * Abschnitt „Workflow › Vorlagen“ (app-rahmen/83, Entscheidung 11): der Reiter „Vorlagen“ des Dialogs auf der Seite.
 * Eine geänderte Vorlage aus einer Datei schreibt sich kurz nach der letzten Eingabe in ihre Datei (Entscheidung 4).
 * Eine eingebaute Vorlage legt erst der Knopf als Datei an: Eine Datei entsteht nicht beim Tippen.
 */
import { computed, onBeforeUnmount, useTemplateRef, watch } from 'vue'
import { useMessages } from '@src/renderer/src/composables/use-i18n'
import ConfigTemplatesTab from '@src/renderer/src/components/workflow/ConfigTemplatesTab.vue'
import '@src/renderer/src/components/workflow/config-sections.css'

const t = useMessages()
const panel = useTemplateRef<InstanceType<typeof ConfigTemplatesTab>>('panel')
const dirty = computed(() => !!panel.value?.dirty)
const builtin = computed(() => !!panel.value?.builtin)

let timer: ReturnType<typeof setTimeout> | undefined
watch(
  () => panel.value?.dirty,
  () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      const one = panel.value
      if (one?.dirty && one.canSave && !one.builtin && !one.busy) void one.save()
    }, 600)
  }
)
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <div class="config-sections workflow-config settings-templates" data-setting="templates">
    <ConfigTemplatesTab ref="panel" />
    <button
      v-if="builtin && dirty"
      type="button"
      class="button"
      :disabled="!panel?.canSave || panel?.busy"
      @click="panel?.save()"
    >
      {{ t.workflow.templates.manage.saveAsFile }}
    </button>
  </div>
</template>
