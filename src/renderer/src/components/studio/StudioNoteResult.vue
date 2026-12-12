<script setup lang="ts">
/**
 * Die Agentennotiz an der Rückmeldung (design-studio/18, N3, N4, Clickdummy
 * C11): aus welchem Auftrag, Änderung, Dateien, was offen ist und was der
 * Agent über seine Prüfung schreibt; daneben die Prüfung als Wort der App.
 * Ohne Angaben „Keine Agentennotiz“. Der Chat zeigt nur Lauf und Ende.
 * Belege aus dem Prüftab (design-studio/20, N4) je mit Herkunft, Zeit und Viewport.
 */
import { computed } from 'vue'
import type { CheckEvidence } from '../../../../shared/studio/check-tab'
import { AGENT_FIELDS } from '../../../../shared/studio/handoff-result'
import { useMessages } from '../../composables/use-i18n'
import { useStudioHandoffsStore } from '../../stores/studio-handoffs'

const props = defineProps<{ noteId: string }>()
const handoffs = useStudioHandoffsStore()
const t = useMessages()

const words = computed(() => t.value.studio.handoff)
const proof = computed(() => t.value.studio.check.evidence)

function findingOf({ finding }: CheckEvidence): string {
  if (finding.kind === 'visible') return proof.value.visible(finding.name)
  if (finding.kind === 'route') return proof.value.route(finding.route)
  return proof.value.capture
}

/** Die Zeit des Belegs als Uhrzeit des Systems. */
const timeOf = (at: string): string => new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
const result = computed(() => handoffs.results.get(props.noteId))
const lines = computed(() => {
  const agent = result.value?.agent
  if (!agent) return []
  return AGENT_FIELDS.flatMap((field) => {
    const value = agent[field]
    return value ? [{ field, label: words.value.result[field], value }] : []
  })
})
</script>

<template>
  <div v-if="result" class="agent-note" data-agent-note>
    <span class="who">{{ words.agentNote(result.handoff) }}</span>
    <template v-if="result.agent">
      <span v-for="line in lines" :key="line.field" :class="{ mono: line.field === 'files' }" :data-field="line.field">
        {{ line.label }}: {{ line.value }}
      </span>
      <p v-if="result.agent.text" class="text">{{ result.agent.text }}</p>
      <span class="checked" data-agent-checked>{{ result.checkedInTab ? words.checked.tab : words.checked.none }}</span>
    </template>
    <ul v-if="result.checks.length" class="evidence" :aria-label="proof.heading" data-check-evidence>
      <li v-for="(evidence, index) in result.checks" :key="index">
        <span>{{ findingOf(evidence) }}</span>
        <span class="word">{{ evidence.passed ? proof.passed : proof.failed }}</span>
        <span class="mono">{{ evidence.origin }}</span>
        <span>{{ timeOf(evidence.at) }}</span>
        <span>{{ proof.viewport(evidence.viewport.width, evidence.viewport.height) }}</span>
      </li>
    </ul>
    <span v-else class="none" data-agent-none>{{ words.noAgentNote }}</span>
  </div>
</template>

<style scoped>
.agent-note {
  display: grid;
  gap: 4px;
  padding: 8px 10px;
  font-size: var(--text-m);
  background: var(--inset);
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
  overflow-wrap: anywhere;
}

.who {
  color: var(--muted);
  font-size: var(--text-s);
  font-weight: 600;
}

.mono {
  font-family: var(--mono);
  font-size: var(--text-s);
}

.text {
  margin: 0;
  white-space: pre-wrap;
}

/* N4, N7: die Prüfung als Wort, neutral; Amber und Blau bleiben dem Session-Status. */
.checked {
  color: var(--text);
  font-weight: 600;
}

.none {
  color: var(--muted);
}

.evidence {
  display: grid;
  gap: 2px;
  margin: 0;
  padding: 0;
  color: var(--muted);
  font-size: var(--text-s);
  list-style: none;
}

.evidence li {
  display: flex;
  flex-wrap: wrap;
  gap: 0 8px;
}

.evidence .word {
  color: var(--text);
  font-weight: 600;
}
</style>
