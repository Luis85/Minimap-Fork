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

/** Was darin gerade läuft, je Art ein Wort. */
function workIn({ stays, sessions, terminals }: QuitSandbox): { text: string; state: string }[] {
  const text = t.value.sandbox.quit
  return [
    ...(stays ? [{ text: text.outside, state: 'status-needs-you' }] : []),
    ...(sessions ? [{ text: text.sessions(sessions), state: 'status-running' }] : []),
    ...(terminals ? [{ text: text.terminals(terminals), state: 'status-running' }] : [])
  ]
}

function removeText({ sessions, terminals }: QuitSandbox): string {
  const text = t.value.sandbox.quit
  return sessions || terminals ? text.stopAndRemove : text.remove
}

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
          <span v-for="{ text, state } in workIn(row)" :key="text" class="status-label" :class="state">
            <span class="status-dot" aria-hidden="true"></span>
            <span class="status-word">{{ text }}</span>
          </span>
          <span>{{ changesOf(row) }}</span>
          <span v-if="row.worktrees">{{ t.sandbox.quit.worktrees(row.worktrees) }}</span>
        </span>
      </span>
      <span v-if="row.stays" class="stays">{{ t.sandbox.quit.stays }}</span>
      <span v-else class="segmented" role="group" :aria-label="t.sandbox.quit.choiceOf(row.name)">
        <button type="button" :aria-pressed="choices[row.id] === 'remove'" @click="choose(row.id, 'remove')">
          {{ removeText(row) }}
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

.details > :not(:first-child)::before {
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
