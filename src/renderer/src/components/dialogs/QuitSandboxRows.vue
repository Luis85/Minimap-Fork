<script setup lang="ts">
import type { QuitSandbox, QuitSandboxChoice } from '../../../../shared/sandbox/quitting'
import { useMessages } from '../../composables/use-i18n'

/**
 * Die Sandbox-Projekte in der Rückfrage beim Beenden (sandbox-projekt/09): je Zeile Name, Zustand als Wort und die
 * Wahl Löschen | Behalten …. Wo jemand außerhalb von Minimap arbeitet, bleibt der Ordner ohne Wahl.
 */
defineProps<{ sandboxes: QuitSandbox[] }>()
const choices = defineModel<Record<string, QuitSandboxChoice>>({ required: true })
const t = useMessages()

const choose = (id: string, choice: QuitSandboxChoice) => (choices.value = { ...choices.value, [id]: choice })

function changesOf({ changes }: QuitSandbox): string {
  const text = t.value.sandbox
  if (changes === null) return text.changesUnknown
  return changes ? text.changes(changes) : text.unchanged
}
</script>

<template>
  <ul class="sandbox-rows">
    <li v-for="row in sandboxes" :key="row.id" class="sandbox-row">
      <span class="label">
        <span class="name truncate" :title="row.name">{{ row.name }}</span>
        <span class="details">
          <span v-if="row.stays" class="status-label status-needs-you">
            <span class="status-dot" aria-hidden="true"></span>
            <span class="status-word">{{ t.sandbox.quit.outside }}</span>
          </span>
          <span v-if="row.sessions" class="status-label status-running">
            <span class="status-dot" aria-hidden="true"></span>
            <span class="status-word">{{ t.sandbox.quit.sessions(row.sessions) }}</span>
          </span>
          <span v-if="row.terminals" class="status-label status-running">
            <span class="status-dot" aria-hidden="true"></span>
            <span class="status-word">{{ t.sandbox.quit.terminals(row.terminals) }}</span>
          </span>
          <span>{{ changesOf(row) }}</span>
          <span v-if="row.worktrees">{{ t.sandbox.quit.worktrees(row.worktrees) }}</span>
        </span>
      </span>
      <span v-if="row.stays" class="stays">{{ t.sandbox.quit.stays }}</span>
      <span v-else class="segmented" role="group" :aria-label="t.sandbox.quit.choiceOf(row.name)">
        <button type="button" :aria-pressed="choices[row.id] === 'remove'" @click="choose(row.id, 'remove')">
          {{ row.sessions || row.terminals ? t.sandbox.quit.stopAndRemove : t.sandbox.quit.remove }}
        </button>
        <button type="button" :aria-pressed="choices[row.id] === 'keep'" @click="choose(row.id, 'keep')">
          {{ t.sandbox.quit.keep }}
        </button>
      </span>
    </li>
  </ul>
</template>

<style scoped>
.sandbox-rows {
  display: grid;
  max-height: 320px;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
}

.sandbox-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 16px;
  padding: 10px 12px;
}

.sandbox-row + .sandbox-row {
  border-top: 1px solid var(--line);
}

.label {
  display: grid;
  flex: 1 1 220px;
  gap: 2px;
  min-width: 0;
}

.name {
  font-weight: 650;
}

.details {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  color: var(--muted);
  font-size: var(--text-s);
}

.details > * + *::before {
  content: '·';
  margin: 0 6px;
  color: var(--hidden);
}

.segmented > button {
  font-size: var(--text-s);
}

.stays {
  color: var(--muted);
  font-size: var(--text-s);
}
</style>
