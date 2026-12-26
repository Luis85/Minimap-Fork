<script setup lang="ts">
/**
 * Abschnitt *Journal* der Gruppe „MCP-Server“ (agenten-zugriff/45, E84), nach *Client-Tokens*: wer wann welche Stufe bekam
 * oder verlor und auf welchem Weg, neueste Einträge zuerst. Eine Stufe, die jemand an Minimap vorbei in die Datei der
 * Einstellungen schrieb, steht hier als „außerhalb von Minimap geändert“. Feste Höhe, die rollt, wie die Liste *Aktiv*.
 */
import { computed, nextTick, ref, useId, useTemplateRef } from 'vue'
import { journalRows } from '../../agent-access/journal-view'
import { useFollowers } from '../../composables/use-followers'
import { useMessages } from '../../composables/use-i18n'
import { useAccessJournalStore } from '../../stores/access-journal'
import { useClientTokensStore } from '../../stores/client-tokens'
import LoadingNotice from '../ui/LoadingNotice.vue'
import AccessJournalEntry from './AccessJournalEntry.vue'

const store = useAccessJournalStore()
const clients = useClientTokensStore()
useFollowers([{ follow: () => store.follow() }])
const t = useMessages()
const words = computed(() => t.value.agentAccess.journal)
const id = useId()
const rows = computed(() => journalRows(store.journal.entries, clients.rows))
/** Was in der Liste fehlt. */
const gaps = computed(() => {
  const { unreadable, newer, pending } = store.journal
  return [
    ...(pending ? [words.value.pending(pending)] : []),
    ...(unreadable ? [words.value.damaged(unreadable)] : []),
    ...(newer ? [words.value.newer] : [])
  ]
})

const list = useTemplateRef<HTMLElement>('list')
/** Wie viele ältere Einträge zuletzt dazukamen, für den Vorleser. */
const loaded = ref(0)
const announced = computed(() => (loaded.value ? words.value.loaded(loaded.value) : ''))

/**
 * Blättert weiter und rollt zum ersten neuen Eintrag. War es die letzte Seite, verschwindet der Knopf; dann bekommt der
 * Eintrag den Fokus.
 */
async function older(): Promise<void> {
  loaded.value = 0
  const known = rows.value.at(-1)?.seq ?? 0
  await store.older()
  const added = rows.value.filter(({ seq }) => seq < known)
  const [first] = added
  if (!first) return
  loaded.value = added.length
  await nextTick()
  const entry = list.value?.querySelector<HTMLElement>(`[data-seq="${first.seq}"]`)
  if (!list.value || !entry) return
  list.value.scrollTop = entry.offsetTop - list.value.offsetTop
  if (!store.journal.more) entry.focus({ preventScroll: true })
}
</script>

<template>
  <section class="access-journal" :aria-labelledby="id" data-section="access-journal">
    <h3 :id="id">{{ words.section }}</h3>
    <LoadingNotice v-if="store.journal.state === 'loading'" :label="words.loading" />
    <template v-else>
      <ol v-if="rows.length" ref="list" class="journal-list" tabindex="0" :aria-labelledby="id">
        <AccessJournalEntry v-for="row in rows" :key="row.seq" :row="row" />
      </ol>
      <p v-else-if="store.journal.state === 'read'" class="settings-empty">{{ words.none }}</p>
      <p v-if="store.journal.state === 'unreadable'" class="note" role="status">{{ words.unreadable }}</p>
      <p v-for="gap in gaps" :key="gap" class="note">{{ gap }}</p>
      <p v-if="store.journal.more" class="control-row">
        <button type="button" class="button quiet" data-older @click="older()">{{ words.older }}</button>
      </p>
      <span class="visually-hidden" role="status">{{ announced }}</span>
    </template>
  </section>
</template>

<style scoped>
.access-journal {
  /* Bezug für die Ansage (.visually-hidden) und für die Lage der Einträge in der Liste. */
  position: relative;
  margin-top: 8px;
}

.journal-list {
  display: grid;
  /* Fünf Einträge und der Anfang des sechsten: Endete die Liste genau zwischen zweien, sähe sie vollständig aus. */
  max-height: 292px;
  /* Platz für den Ring um einen Eintrag; der Text bleibt in der Flucht der Seite. */
  margin: 0 -6px;
  padding: 0;
  overflow: auto;
  list-style: none;
}

.note {
  margin: 6px 0 0;
  color: var(--muted);
  font-size: var(--text-s);
}
</style>
