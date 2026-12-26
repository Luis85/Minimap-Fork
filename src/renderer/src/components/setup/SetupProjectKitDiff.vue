<script setup lang="ts">
import { computed } from 'vue'
import { KIT_FILE } from '../../../../shared/project-kit/head'
import { useMessages } from '../../composables/use-i18n'
import type { useProjectKit } from '../../composables/use-project-kit'
import { kitDialog } from '../../setup/project-kit'
import McpProjectDiff from '../mcp-server/McpProjectDiff.vue'

/**
 * Der Diff vor dem Schreiben oder Entfernen des Projekt-Kits (geteilte-domaene/11), solange einer offen ist. Er steht neben
 * dem Dialog „Projekt einrichten“, nicht in dessen Formular: Strg+Enter im Diff darf nicht „Einrichten“ auslösen.
 */
const props = defineProps<{ kit: ReturnType<typeof useProjectKit>; environmentName: string }>()
const { asking, changed, busy, confirm, close } = props.kit
const t = useMessages()
const words = computed(() => asking.value && kitDialog(asking.value.status, asking.value.action, t.value.setup.kit))
</script>

<template>
  <McpProjectDiff
    v-if="asking && words"
    v-bind="words"
    :path="`${environmentName}/${KIT_FILE}`"
    :view="asking.view"
    :changed="changed"
    :busy="busy"
    fold
    @confirm="confirm"
    @close="close"
  />
</template>
