<script setup lang="ts">
/**
 * Abschnitt *Journal* der Gruppe „MCP-Server“ (agenten-zugriff/45, E84), nach *Client-Tokens*: wer wann welche Stufe bekam
 * oder verlor und auf welchem Weg, neueste Einträge zuerst. Eine Stufe, die jemand an Minimap vorbei in die Datei der
 * Einstellungen schrieb, steht hier als „außerhalb von Minimap geändert“. Feste Höhe, die rollt, wie die Liste *Aktiv*.
 */
import { computed, useId } from 'vue'
import { journalRows } from '../../agent-access/journal-view'
import { useFollowers } from '../../composables/use-followers'
import { useMessages } from '../../composables/use-i18n'
import { useAccessJournalStore } from '../../stores/access-journal'
import { useClientTokensStore } from '../../stores/client-tokens'
import { formatTime, formatWhen } from '../../util/format'
import LoadingNotice from '../ui/LoadingNotice.vue'

const store = useAccessJournalStore()
const clients = useClientTokensStore()
useFollowers([{ follow: () => store.follow() }])
const t = useMessages()
const words = computed(() => t.value.agentAccess.journal)
const id = useId()
const rows = computed(() => journalRows(store.journal.entries, clients.rows))
/** Was in der Liste fehlt. */
const gaps = computed(() => {
  const { unreadable, newer } = store.journal
  return [...(unreadable ? [words.value.damaged(unreadable)] : []), ...(newer ? [words.value.newer] : [])]
})
</script>

<template>
  <section class="access-journal" :aria-labelledby="id" data-section="access-journal">
    <h3 :id="id">{{ words.section }}</h3>
    <LoadingNotice v-if="store.journal.state === 'loading'" :label="words.loading" />
    <p v-else-if="store.journal.state === 'unreadable'" class="note" role="status">{{ words.unreadable }}</p>
    <template v-else>
      <ol v-if="rows.length" class="journal-list" tabindex="0" :aria-labelledby="id">
        <li v-for="row in rows" :key="row.seq" :data-foreign="row.foreign || undefined">
          <span class="what">{{ row.what }}</span>
          <span class="meta">
            <time :datetime="new Date(row.at).toISOString()" :title="formatTime(row.at)">{{ formatWhen(row.at) }}</time>
            {{ row.how && `· ${row.how}` }}
          </span>
        </li>
      </ol>
      <p v-else class="settings-empty">{{ words.none }}</p>
      <p v-for="gap in gaps" :key="gap" class="note">{{ gap }}</p>
      <p v-if="store.journal.more" class="control-row">
        <button type="button" class="button quiet" data-older @click="store.older()">{{ words.older }}</button>
      </p>
    </template>
  </section>
</template>

<style scoped>
.access-journal {
  margin-top: 8px;
}

.journal-list {
  display: grid;
  max-height: 260px;
  margin: 0;
  padding: 0;
  overflow: auto;
  list-style: none;
}

.journal-list li {
  display: grid;
  gap: 2px;
  padding: 6px 0;
}

.journal-list li + li {
  border-top: 1px solid var(--line);
}

.what {
  color: var(--text);
  overflow-wrap: anywhere;
}

.journal-list li[data-foreign] .what,
.journal-list li[data-foreign] .meta {
  color: var(--text);
  font-weight: 600;
}

.meta,
.note {
  color: var(--muted);
  font-size: var(--text-s);
  overflow-wrap: anywhere;
}

.note {
  margin: 6px 0 0;
}
</style>
