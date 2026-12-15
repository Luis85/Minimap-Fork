<script setup lang="ts">
/**
 * Der Schritt und die Werkzeuge im Kopf der Ansicht eines Worktrees
 * (worktree-management/28, Q43): links der eine Primärknopf der Ansicht, gesperrt
 * mit dem Wort, warum („Aufräumen · 1 Session läuft“), ohne Schritt keiner;
 * daneben leise die übrigen Einträge des Menüs ⋯. Gesperrt heißt `aria-disabled`:
 * Der Knopf bleibt mit der Tastatur erreichbar.
 */
import { computed } from 'vue'
import { execute, type MenuEntry, type WorktreeMenuCommandId } from '../../../../shared/commands'
import type { WorktreeView } from '../../../../shared/git/worktrees'
import { useMessages } from '../../composables/use-i18n'
import { useWorktreeActions } from '../../composables/use-worktree-actions'

const props = defineProps<{
  path: string
  /** Fehlt, bis die Liste der Worktrees gelesen ist. */
  worktree: WorktreeView | undefined
}>()

const t = useMessages()
const { actionsOf, runsOf } = useWorktreeActions()

/** Vor dem ersten Lesen steht nur der Pfad fest: kein Schritt, die Werkzeuge schon. */
const known = computed<WorktreeView>(
  () => props.worktree ?? { path: props.path, branch: null, base: null, owner: { kind: 'none' }, state: null, since: 0 }
)
const actions = computed(() => actionsOf(known.value))

function run({ id, enabled }: MenuEntry<WorktreeMenuCommandId>): void {
  if (enabled) execute(runsOf(props.path), id, undefined)
}
</script>

<template>
  <div class="worktree-actions">
    <button
      v-if="actions.step"
      type="button"
      class="button primary"
      :aria-disabled="!actions.step.enabled || undefined"
      @click="run(actions.step)"
    >
      {{ actions.step.label }}
    </button>
    <div class="tools" role="group" :aria-label="t.sidebar.worktreeList.tools">
      <button
        v-for="tool in actions.tools"
        :key="tool.id"
        type="button"
        class="button quiet"
        :aria-disabled="!tool.enabled || undefined"
        @click="run(tool)"
      >
        {{ tool.label }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.worktree-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 16px;
  margin: 0 0 22px;
  padding: 0 0 17px;
  border-bottom: 1px solid var(--line);
}

.tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px;
}

/* Ohne Schritt davor bündig mit dem Text darüber. */
.tools:first-child {
  margin-inline-start: -7px;
}

.tools .button {
  min-height: 29px;
  padding: 3px 7px;
  font-size: var(--text-s);
}
</style>
