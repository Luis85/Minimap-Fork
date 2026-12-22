<script setup lang="ts">
import type { SandboxChangesReply } from '../../../../shared/sandbox/changes'
import type { OrphanedSandbox } from '../../../../shared/sandbox/orphan'
import { useMessages } from '../../composables/use-i18n'
import { lossTexts } from '../../start/sandbox-texts'

/** Die Angaben einer verwaisten Sandbox in `StartCardDetails.vue`: Zustand, Änderungen und Worktrees. */
defineProps<{
  orphan: OrphanedSandbox
  changes?: SandboxChangesReply | undefined
  /** Dort arbeitet Fremdes, oder es lässt sich nicht nachsehen. */
  foreign?: boolean
}>()
const t = useMessages()
</script>

<template>
  <span class="state-word status-label">
    <span class="status-dot" aria-hidden="true"></span>
    <span class="status-word">{{ orphan.notDeleted ? t.sandbox.orphan.notDeleted : t.sandbox.orphan.orphaned }}</span>
  </span>
  <span v-if="foreign">{{ t.sandbox.orphan.outside }}</span>
  <template v-if="changes">
    <span v-for="text in lossTexts(t, changes)" :key="text" class="changes">{{ text }}</span>
  </template>
</template>
