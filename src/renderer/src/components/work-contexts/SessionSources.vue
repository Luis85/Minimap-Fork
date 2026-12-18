<script setup lang="ts">
/**
 * Wissensquellen einer Session (M15, Ticket 63; D12, D14, D33, D54; Clickdummy Weg 04). Die
 * Zielsession wählt der Nutzer ausdrücklich, bevor er etwas verknüpft. Je Stand: Projekt, Zustand,
 * Version (dynamisch oder fest) und als Wort, ob die Quelle nur verknüpft, freigegeben, bestätigt,
 * tatsächlich verwendet oder widerrufen ist. Nachladen öffnet die Auswahl der Abschnitte.
 */
import { computed, watch } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useSessionsStore } from '../../stores/sessions'
import { useWorkContextSourcesStore } from '../../stores/work-context-sources'
import {
  choiceOf,
  earlierRows,
  sourceGroups,
  statusLine,
  versionOptions,
  versionValue
} from '../../work-contexts/sources'
import AppIcon from '../ui/AppIcon.vue'
import ModalDialog from '../ui/ModalDialog.vue'
import SessionSourceLoad from './SessionSourceLoad.vue'

const props = defineProps<{ session?: string }>()
const emit = defineEmits<{ close: [] }>()

const t = useMessages()
const words = computed(() => t.value.workContextSources)
const sources = useWorkContextSourcesStore()
const sessions = useSessionsStore()
const natives = computed(() => (sessions.sessions ?? []).filter((item) => item.kind === 'native' && !item.archived))
const target = computed(() => sources.session && natives.value.find((item) => item.id === sources.session))
const label = (id: string) => natives.value.find((item) => item.id === id)?.title ?? id
const groups = computed(() => sourceGroups(sources.view))
const earlier = computed(() => (sources.session ? earlierRows(sources.view, sources.session, words.value) : []))
const problem = computed(() => sources.problem && t.value.workContexts.problems[sources.problem.reason])

watch(
  () => props.session,
  (session) => void sources.choose(session),
  { immediate: true }
)

function setVersion(contextId: string, event: Event): void {
  const choice = choiceOf((event.target as HTMLSelectElement).value)
  if (choice) void sources.setChoice(contextId, choice)
}
</script>

<template>
  <ModalDialog
    class="modal-dialog session-sources"
    :busy="sources.busy"
    return-focus
    aria-labelledby="session-sources-title"
    @close="emit('close')"
  >
    <header class="dialog-heading">
      <h1 id="session-sources-title">{{ words.title }}</h1>
      <button
        type="button"
        class="button quiet close"
        :aria-label="t.sessionDialogs.closeDialog"
        @click="emit('close')"
      >
        <AppIcon name="close" />
      </button>
    </header>
    <div class="body">
      <template v-if="!sources.session">
        <h2>{{ words.chooseSession }}</h2>
        <p v-if="!natives.length" role="status">{{ words.noSessions }}</p>
        <button
          v-for="item in natives"
          :key="item.id"
          type="button"
          class="button full"
          @click="sources.choose(item.id)"
        >
          {{ item.title ?? item.id }}
        </button>
      </template>
      <template v-else>
        <p class="target">
          <b>{{ words.target(target ? label(target.id) : sources.session) }}</b> · {{ words.readOnly }}
        </p>
        <section v-for="group in groups" :key="group.projectId" class="group">
          <h2>{{ group.project }}<template v-if="group.foreign"> · {{ words.foreign }}</template></h2>
          <div v-for="row in group.rows" :key="row.id" class="row" :data-linked="!!row.source">
            <div class="head">
              <div>
                <b>{{ row.title }}</b>
                <div class="meta">{{ t.workContexts.states[row.state] }} · V{{ row.revision }}</div>
              </div>
              <button
                v-if="row.source"
                type="button"
                class="button quiet small"
                :aria-label="words.remove(row.title)"
                :disabled="sources.busy"
                @click="sources.unlink(row.id)"
              >
                <AppIcon name="close" />
              </button>
              <button v-else type="button" class="button small" :disabled="sources.busy" @click="sources.link(row.id)">
                {{ words.link }}
              </button>
            </div>
            <div v-if="row.source && row.status" class="linked">
              <select
                :aria-label="words.version(row.title)"
                :value="versionValue(row.source)"
                :disabled="sources.busy"
                @change="setVersion(row.id, $event)"
              >
                <option v-for="option in versionOptions(row, words)" :key="option.value" :value="option.value">
                  {{ option.label }}
                </option>
              </select>
              <button
                type="button"
                class="button small primary"
                :disabled="sources.busy"
                @click="sources.openPreview(row.id)"
              >
                {{ words.load }}
              </button>
              <button
                v-if="row.source.grant === 'live'"
                type="button"
                class="button small"
                :disabled="sources.busy"
                @click="sources.revoke(row.id)"
              >
                {{ words.revoke }}
              </button>
              <small role="status">{{ statusLine(row.status, words) }}</small>
            </div>
          </div>
        </section>
        <section v-if="earlier.length" class="group">
          <h2>{{ words.earlier }}</h2>
          <p v-for="item in earlier" :key="item.id" class="meta">{{ item.label }}</p>
        </section>
      </template>
      <p v-if="problem" role="alert">{{ problem }}</p>
    </div>
    <div class="actions">
      <button type="button" class="button primary" @click="emit('close')">{{ words.done }}</button>
    </div>
    <SessionSourceLoad v-if="sources.preview" :session="target ? label(target.id) : (sources.session ?? '')" />
  </ModalDialog>
</template>

<style scoped>
/* Rahmen und Knopfleiste: `modal-dialog` in styles/dialogs.css. */
.session-sources {
  width: min(560px, calc(100vw - 24px));
}

.body {
  display: grid;
  gap: 12px;
  max-height: min(70vh, 640px);
  padding: 12px 16px;
  overflow: auto;
}

.body h2 {
  margin: 0;
  font-size: var(--text-base);
}

.target,
.meta {
  margin: 0;
  color: var(--muted);
  font-size: var(--text-s);
}

.group,
.row {
  display: grid;
  gap: 6px;
}

.row {
  padding: 8px 0;
  border-top: 1px solid var(--line);
}

.head,
.linked {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
  justify-content: space-between;
}

.linked {
  justify-content: start;
}

.linked small {
  flex-basis: 100%;
  color: var(--muted);
}

.actions {
  display: flex;
  justify-content: end;
  padding: 12px 16px;
}
</style>
