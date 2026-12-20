<script setup lang="ts">
/**
 * Die gespeicherten Werkzeuge unter „Komponenten“ (agent-driven-interactions/23; Q69, auswahlseiten.md „Offline-Nutzung
 * umfasst Darstellung, Eingaben, Historie und lokale Werkzeuge“): je Werkzeug seine Funktionen, jede mit dem Wort
 * „Lokal“ oder „Braucht Agent“, und der Zustand der Verbindung als Wort. Öffnen zeigt den gespeicherten Stand im
 * App-Rahmen; dafür braucht es weder Session noch Agent.
 */
import { computed } from 'vue'
import type { FrameItem } from '../../../../shared/interactions/frame'
import { needsAgent, toolFunctions } from '../../../../shared/interactions/tool-functions'
import { useMessages } from '../../composables/use-i18n'
import { useInteractionPinsStore } from '../../stores/interaction-pins'
import { useInteractionsStore } from '../../stores/interactions'
import { useSessionsStore } from '../../stores/sessions'

const t = useMessages()
const words = computed(() => t.value.interactions.library)
const store = useInteractionsStore()
const pins = useInteractionPinsStore()
const sessions = useSessionsStore()

const tools = computed(() => store.items.filter((item) => pins.kinds[item.interactionId] === 'tool'))

/** Verbunden heißt: Die Session der Frage ist bekannt und läuft noch; sonst geht nur, was lokal ist. */
function connected(item: FrameItem): boolean {
  const session = sessions.sessions?.find((one) => one.id === item.sessionId)
  return session?.status !== undefined && session.status !== 'ended'
}

function open(item: FrameItem): void {
  store.components = false
  store.choose(item.interactionId)
}
</script>

<template>
  <section v-if="tools.length" class="tool-shelf" aria-labelledby="decision-tools" data-test="tools">
    <h3 id="decision-tools">{{ words.tools }}</h3>
    <ul>
      <li v-for="item in tools" :key="item.interactionId" :data-tool="item.interactionId">
        <div class="tool-head">
          <span class="tool-name">{{ t.interactions.questionName(item.title, item.question.text) }}</span>
          <span class="tool-connection" data-test="tool-connection">
            {{ connected(item) ? words.connected : words.offline }}
          </span>
          <button type="button" class="button quiet small" data-test="tool-open" @click="open(item)">
            {{ words.openTool }}
          </button>
        </div>
        <ul class="tool-functions">
          <li
            v-for="fn in toolFunctions(item)"
            :key="fn"
            :data-function="fn"
            :data-agent="needsAgent(fn) ? 'needs' : 'local'"
          >
            {{ words.functions[fn] }} · {{ needsAgent(fn) ? words.needsAgent : words.local }}
          </li>
        </ul>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.tool-shelf {
  display: grid;
  gap: 6px;
}

h3 {
  margin: 0;
  font-size: var(--text-m);
}

ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

.tool-shelf > ul > li {
  display: grid;
  gap: 4px;
  padding: 6px 0;
  border-bottom: 1px solid var(--border);
}

.tool-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 12px;
}

.tool-name {
  font-weight: 600;
  overflow-wrap: anywhere;
}

.tool-connection,
.tool-functions {
  font-size: var(--text-s);
  color: var(--muted);
}

.tool-functions {
  display: flex;
  flex-wrap: wrap;
  gap: 2px 12px;
}

.tool-functions [data-agent='needs'] {
  color: var(--text);
}
</style>
