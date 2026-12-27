<script setup lang="ts">
/**
 * Eigene MCP-Server im Abschnitt „Anbieter › Ollama“ (ollama-integration/11, G12, G23): die Server dieses Ordners vor
 * denen für alle Ordner, je Server eine Zeile mit Geltung als Wort und Befehl oder URL; hinzufügen, bearbeiten und
 * entfernen im Formular (`ProviderOllamaServerForm.vue`). Gespeichert wird sofort in `ollamaMcpServers` und
 * `ollamaFolderMcpServers`; ein Eintrag gilt ab dem nächsten Lauf. Nie aus `.mcp.json`.
 *
 * Neue Werte von Variablen gehen in den Schlüsselbund (app-rahmen/133): Gelingt das nicht, bleibt das Formular offen und
 * nennt den Grund. In der Überschrift steht als Wort, was noch im Klartext liegt oder sich nicht lesen ließ.
 */
import { computed, ref } from 'vue'
import type { McpServerChange, StoredMcpServer } from '../../../../shared/local-agent/mcp-servers'
import { useMessages } from '../../composables/use-i18n'
import {
  draftOf,
  emptyDraft,
  isTaken,
  leftByMove,
  serverOf,
  serverSummary,
  type HalfMove,
  type ServerDraft,
  type ServerFailure,
  type ServerScope
} from '../../settings/ollama-servers'
import { useEnvironmentStore } from '../../stores/environment'
import { useSettingsStore } from '../../stores/settings'
import ProviderOllamaServerForm from './ProviderOllamaServerForm.vue'
import SecretMoveState from './SecretMoveState.vue'
import SettingRightsState from './SettingRightsState.vue'
import SettingsRow from './SettingsRow.vue'

interface Listed {
  server: StoredMcpServer
  scope: ServerScope
}

const t = useMessages()
const own = computed(() => t.value.providerSettings.ollamaSettings)
const settings = useSettingsStore()
const environments = useEnvironmentStore()
const folder = computed(() => environments.environment?.path)

function listOf(scope: ServerScope): readonly StoredMcpServer[] {
  if (scope === 'all') return settings.values.ollamaMcpServers
  return (folder.value && settings.values.ollamaFolderMcpServers[folder.value]) || []
}
const listed = computed<Listed[]>(() => [
  ...(folder.value ? listOf('folder').map((server) => ({ server, scope: 'folder' as const })) : []),
  ...listOf('all').map((server) => ({ server, scope: 'all' as const }))
])

/** Nicht alles kam an. `written`: Der gesetzte Server steht trotzdem schon an seinem Ort. */
interface Unsaved {
  failure: ServerFailure
  written?: StoredMcpServer | undefined
}

/** Macht die Änderungen in einem Zug; der Hauptprozess meldet die Listen danach allen Fenstern. */
async function write(changes: Partial<Record<ServerScope, McpServerChange>>): Promise<Unsaved | undefined> {
  const saved = await settings.saveServers(changes)
  if ('ok' in saved) return undefined
  const { reason } = saved
  const failure = { reason: reason === 'unavailable' || reason === 'duplicate' ? reason : 'failed' } as const
  return { failure, ...('written' in saved && { written: saved.written }) }
}

const unreadable = computed(
  () => settings.isUnreadable('ollamaMcpServers') || settings.isUnreadable('ollamaFolderMcpServers', folder.value)
)
/** Ein Entfernen, das nicht ankam; am Formular steht der Grund dort. */
const notRemoved = ref(false)

/** Was das Formular gerade bearbeitet: einen neuen Server, oder einen vorhandenen (`replacing`). */
const editing = ref<{ draft: ServerDraft; replacing?: Listed }>()
const failure = ref<ServerFailure>()
/** Das Verschieben aus diesem Formular, wenn es auf halbem Weg scheiterte. Das sagt nur der Hauptprozess. */
let half: HalfMove | undefined
const keyOf = (item: Listed) => `${item.scope}:${item.server.name}`
const editingKey = computed(() => editing.value?.replacing && keyOf(editing.value.replacing))

function open(next: { draft: ServerDraft; replacing?: Listed }): void {
  editing.value = next
  failure.value = undefined
  half = undefined
}
const add = () => open({ draft: emptyDraft(folder.value ? 'folder' : 'all') })
const edit = (item: Listed) => open({ draft: draftOf(item.server, item.scope), replacing: item })
async function remove(item: Listed): Promise<void> {
  notRemoved.value = !!(await write({ [item.scope]: { remove: item.server.name } }))
}

/** Was ein halbes Verschieben aus diesem Formular an diesem Ort schon ablegte. */
const leftAt = (scope: ServerScope): string | undefined =>
  half?.scope === scope ? leftByMove(listOf(scope), half) : undefined

async function save(draft: ServerDraft): Promise<void> {
  const read = serverOf(draft)
  if ('reason' in read) {
    failure.value = read
    return
  }
  const before = editing.value?.replacing
  const moved = before && before.scope !== draft.scope
  const replaces = moved || !before ? leftAt(draft.scope) : before.server.name
  if (isTaken(listOf(draft.scope), read.value.name, replaces)) {
    failure.value = { reason: 'duplicate' }
    return
  }
  // Wählte der Nutzer nach dem Scheitern wieder den alten Ort, geht auch der halb verschobene Server.
  const undone = half && half.scope !== draft.scope ? leftAt(half.scope) : undefined
  const form = editing.value
  const unsaved = await write({
    ...(half && undone !== undefined && { [half.scope]: { remove: undone } }),
    ...(moved && { [before.scope]: { remove: before.server.name } }),
    [draft.scope]: { set: read.value, ...(replaces !== undefined && { replaces }) }
  })
  // Brach der Nutzer inzwischen ab, gehört das Ergebnis nicht zu dem Formular, das jetzt offen ist.
  if (editing.value !== form) return
  failure.value = unsaved?.failure
  if (unsaved?.written && moved) half = { scope: draft.scope, server: unsaved.written }
  if (!unsaved) editing.value = undefined
}
</script>

<template>
  <h2 class="with-action" data-setting="ollama-servers">
    {{ own.servers }}
    <span class="heading-end">
      <SettingRightsState v-if="unreadable" source="strictest" :effect="t.settingsPage.strictest.ollamaServers" />
      <SecretMoveState :result="settings.standing.secrets" />
      <span v-if="notRemoved" class="state error" role="status">{{ t.settingsPage.notSaved }}</span>
      <button type="button" class="button quiet add-server" :disabled="!!editing" @click="add">
        {{ own.addServer }}
      </button>
    </span>
  </h2>
  <template v-for="item in listed" :key="keyOf(item)">
    <ProviderOllamaServerForm
      v-if="editing && editingKey === keyOf(item)"
      :draft="editing.draft"
      :with-folder="!!folder"
      :failure="failure"
      @save="save"
      @cancel="editing = undefined"
    />
    <SettingsRow v-else :label="item.server.name" :setting="`ollama-server-${keyOf(item)}`" :scope="item.scope" group>
      <span class="state summary" :title="serverSummary(item.server)">{{ serverSummary(item.server) }}</span>
      <button type="button" class="button quiet edit" :disabled="!!editing" @click="edit(item)">{{ own.edit }}</button>
      <button type="button" class="button quiet remove" :disabled="!!editing" @click="remove(item)">
        {{ own.remove }}
      </button>
    </SettingsRow>
  </template>
  <ProviderOllamaServerForm
    v-if="editing && !editing.replacing"
    :draft="editing.draft"
    :with-folder="!!folder"
    :failure="failure"
    @save="save"
    @cancel="editing = undefined"
  />
</template>

<style scoped>
.summary {
  overflow: hidden;
  min-width: 0;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: var(--mono);
}
</style>
