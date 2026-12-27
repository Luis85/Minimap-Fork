<script setup lang="ts">
/**
 * „Aus Minimap“ (remote-control/246): die Suche des Rechners als Blatt über dem Eingabefeld. Es bleibt offen, bis man fertig
 * gewählt hat; ohne Eingabe steht zuerst da, was zuletzt offen war.
 */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed, onMounted, ref, useTemplateRef } from 'vue'
import {
  MAX_FIND,
  mentionGroups,
  mentionKey,
  type FindScope,
  type MentionGroup,
  type RemoteHit
} from '../../../../../shared/remote/mentions'
import { useFind } from '../../composables/use-find'
import type { MentionInput } from '../../composables/use-mentions'
import { useRemoteText } from '../../composables/use-remote-text'
import BottomSheet from '../frame/BottomSheet.vue'
import MentionRow from './MentionRow.vue'

/** Unter „Alle“ zeigt jede Gruppe so viele, wie am Rechner. */
const FIRST = 5

const props = defineProps<{ mentions: MentionInput; scope: FindScope }>()
defineEmits<{ close: [] }>()
const t = useRemoteText()
const query = ref('')
const tab = ref<MentionGroup | 'all'>('all')
const tabs = ['all', ...mentionGroups] as const
const field = useTemplateRef('field')
const { found, asked, failed, ask } = useFind(props.scope, query)

const wanted = computed(() => (tab.value === 'all' ? mentionGroups : [tab.value]))
const recent = computed(() => wanted.value.flatMap((group) => found.value?.recent?.[group] ?? []))
const groups = computed(() => {
  const above = new Set(recent.value.map(mentionKey))
  return wanted.value.flatMap((group) => {
    const hits = found.value?.[group].filter((hit) => !above.has(mentionKey(hit))) ?? []
    const all = tab.value === 'all'
    if (!hits.length) return []
    return [
      {
        group,
        hits: all ? hits.slice(0, FIRST) : hits,
        opens: all && hits.length > FIRST,
        cut: !all && !!found.value?.more.includes(group)
      }
    ]
  })
})
const none = computed(() => {
  if (!found.value || found.value.pending || recent.value.length || groups.value.length) return undefined
  return asked.value.trim() ? t.value.mentions.none(asked.value.trim()) : t.value.mentions.empty
})
const notes = computed(() => {
  const words = t.value.mentions
  const { pending, unread } = found.value ?? {}
  return [
    props.mentions.full && words.full,
    none.value,
    unread && wanted.value.includes('tickets') && words.unread,
    pending && wanted.value.includes('files') && words.reading
  ].filter((note) => typeof note === 'string')
})
function toggle(hit: RemoteHit): void {
  const { kind, id, parts } = hit
  if (props.mentions.has(hit)) props.mentions.remove(hit)
  else props.mentions.add([{ kind, id, title: parts.map(({ text }) => text).join('') }])
}
const locked = (hit: RemoteHit): boolean => props.mentions.full && !props.mentions.has(hit)
onMounted(() => field.value?.focus())
</script>

<template>
  <BottomSheet :title="t.mentions.pick" @close="$emit('close')">
    <div class="find">
      <div class="bar">
        <input
          ref="field"
          v-model="query"
          class="w-full rounded-xl border-accented bg-elevated px-3 text-default placeholder:text-dimmed"
          type="search"
          enterkeyhint="search"
          autocapitalize="off"
          autocomplete="off"
          autocorrect="off"
          spellcheck="false"
          :maxlength="MAX_FIND"
          :placeholder="t.mentions.field"
          :aria-label="t.mentions.field"
          @keydown.enter.prevent
        />
        <div class="tabs" role="group" :aria-label="t.mentions.filter">
          <button v-for="one in tabs" :key="one" type="button" :aria-pressed="tab === one" @click="tab = one">
            {{ t.mentions.tabs[one] }}
          </button>
        </div>
      </div>
      <section v-if="recent.length" :aria-label="t.mentions.recent">
        <h3>{{ t.mentions.recent }}</h3>
        <MentionRow
          v-for="hit in recent"
          :key="mentionKey(hit)"
          :hit="hit"
          :chosen="mentions.has(hit)"
          :disabled="locked(hit)"
          @toggle="toggle(hit)"
        />
      </section>
      <section v-for="{ group, hits, opens, cut } in groups" :key="group" :aria-label="t.mentions.tabs[group]">
        <h3>{{ t.mentions.tabs[group] }}</h3>
        <MentionRow
          v-for="hit in hits"
          :key="mentionKey(hit)"
          :hit="hit"
          :chosen="mentions.has(hit)"
          :disabled="locked(hit)"
          @toggle="toggle(hit)"
        />
        <button v-if="opens" type="button" class="more" @click="tab = group">
          {{ t.mentions.more(t.mentions.tabs[group]) }}
        </button>
        <p v-if="cut">{{ t.mentions.cut(hits.length) }}</p>
      </section>
      <div role="status">
        <p v-for="note in notes" :key="note">{{ note }}</p>
      </div>
      <div v-if="failed" class="failed" role="alert">
        <p>{{ t.mentions.failed }}</p>
        <UButton color="neutral" variant="outline" @click="ask">{{ t.retry }}</UButton>
      </div>
    </div>
  </BottomSheet>
</template>

<style scoped>
/* Immer gleich hoch: Das Feld springt nicht, wenn Treffer kommen oder gehen. */
.find {
  box-sizing: border-box;
  height: 100dvh;
  max-height: 100%;
}

.bar {
  position: sticky;
  top: 0;
  z-index: 1;
  display: grid;
  gap: 8px;
  padding: 4px 16px 8px;
  background: var(--surface);
}

.tabs {
  display: flex;
  gap: 4px;
}

.tabs button {
  flex: 1 1 auto;
  min-width: 44px;
  min-height: 44px;
  padding: 0 6px;
  color: var(--muted);
  font: inherit;
  font-size: var(--text-m);
  font-weight: 600;
  background: none;
  border: 0;
  border-radius: 10px;
  cursor: pointer;
}

.tabs button[aria-pressed='true'] {
  color: var(--text);
  background: var(--hover);
}

.tabs button:focus-visible,
.more:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}

h3 {
  margin: 0;
  padding: 10px 16px 2px;
  color: var(--muted);
  font-size: var(--text-s);
  font-weight: 600;
}

.more {
  min-height: 44px;
  padding: 0 16px;
  color: var(--accent);
  font: inherit;
  font-size: var(--text-m);
  font-weight: 600;
  background: none;
  border: 0;
  cursor: pointer;
}

p {
  margin: 0;
  padding: 10px 16px;
  color: var(--muted);
  font-size: var(--text-m);
  overflow-wrap: anywhere;
}

.failed {
  padding: 0 16px;
}

.failed p {
  padding-inline: 0;
  color: var(--amber);
}
</style>
