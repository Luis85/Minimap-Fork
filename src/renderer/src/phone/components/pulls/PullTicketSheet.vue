<script setup lang="ts">
/**
 * Tickets eines Pull Requests wählen (remote-control/530): oben die verknüpften, darunter, was die Suche des Rechners findet.
 * Ein Tipp verknüpft oder löst sofort; ein gelöstes bleibt stehen, bis das Blatt zugeht, damit ein zweiter Tipp es zurückholt.
 */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed, ref, watch } from 'vue'
import { MAX_FIND, type RemoteHit } from '../../../../../shared/remote/mentions'
import type { RemotePullView } from '../../../../../shared/remote/pulls'
import { useConnection } from '../../composables/use-connection'
import { useFind } from '../../composables/use-find'
import { usePullTickets } from '../../composables/use-pull-tickets'
import { useRemoteText } from '../../composables/use-remote-text'
import BottomSheet from '../frame/BottomSheet.vue'
import MentionRow from '../mentions/MentionRow.vue'

const props = defineProps<{
  pull: string
  /** Die Kennung seines Projekts: Darin sucht es. Ohne lässt sich nur lösen. */
  project: string | undefined
  items: RemotePullView['view']['tickets']['items']
}>()
const emit = defineEmits<{ close: []; changed: [] }>()
const t = useRemoteText()
const { online } = useConnection()
const query = ref('')
const search = props.project === undefined ? undefined : useFind({ project: props.project }, query)
const { problem, isLinked, isFresh, toggle } = usePullTickets(
  () => props.pull,
  () => props.items.flatMap(({ path }) => path ?? []),
  () => emit('changed')
)
/** Was verknüpft ist oder es war, seit das Blatt offen ist. */
const seen = ref(new Map<string, RemoteHit>())
watch(
  [() => props.items, query],
  ([items, asked], [, before]) => {
    for (const { path, name, state } of items)
      // Ein Treffer bleibt nach dem Tipp an seinem Platz, bis eine neue Suche kommt: Fokus und Finger bleiben auf ihm.
      if (path !== undefined && (seen.value.has(path) || !isFresh(path) || asked !== before))
        seen.value.set(path, {
          ...{ kind: 'ticket', id: path, parts: [{ text: name, match: false }] },
          context: state ?? t.value.pulls.progress.missing
        })
  },
  { immediate: true }
)
const words = computed(() => query.value.trim().toLowerCase().split(/\s+/))
const own = computed(() =>
  [...seen.value.values()].filter(({ parts }) => {
    const name = parts.map(({ text }) => text.toLowerCase()).join('')
    return words.value.every((word) => name.includes(word))
  })
)
const others = computed(() =>
  (search?.found.value?.tickets ?? []).filter(({ kind, id }) => kind === 'ticket' && !seen.value.has(id))
)
const none = computed(() => {
  const read = search?.found.value
  if (!read || read.pending || own.value.length || others.value.length) return undefined
  const asked = search.asked.value.trim()
  return asked ? t.value.mentions.none(asked) : t.value.mentions.empty
})
</script>

<template>
  <BottomSheet :title="t.pulls.links.title" steady @close="$emit('close')">
    <div class="h-dvh max-h-full">
      <div class="sticky top-0 z-1 bg-(--surface) px-4 pt-1 pb-2">
        <input
          v-if="search"
          v-model="query"
          class="w-full rounded-xl border-accented bg-elevated px-3 text-default placeholder:text-dimmed"
          type="search"
          enterkeyhint="search"
          autocapitalize="off"
          autocomplete="off"
          autocorrect="off"
          spellcheck="false"
          :maxlength="MAX_FIND"
          :placeholder="t.pulls.links.field"
          :aria-label="t.pulls.links.field"
          @keydown.enter.prevent
        />
        <p v-else class="m-0 text-sm text-muted">{{ t.pulls.links.onlyUnlink }}</p>
        <p v-if="problem" class="mt-2 mb-0 text-sm wrap-anywhere text-error" role="alert">
          {{ t.pulls.links.refused[problem] }}
        </p>
      </div>
      <section
        v-for="{ title, hits } in [
          { title: t.pulls.links.linked, hits: own },
          { title: t.pulls.links.more, hits: others }
        ].filter((part) => part.hits.length)"
        :key="title"
        :aria-label="title"
      >
        <h3 class="m-0 px-4 pt-2.5 pb-0.5 text-sm font-semibold text-muted">{{ title }}</h3>
        <MentionRow
          v-for="hit in hits"
          :key="hit.id"
          :hit="hit"
          :chosen="isLinked(hit.id)"
          :disabled="!online"
          @toggle="toggle(hit.id)"
        />
      </section>
      <p v-if="none" class="m-0 px-4 py-2.5 text-muted" role="status">{{ none }}</p>
      <div v-if="search?.failed.value" class="px-4 py-2.5" role="alert">
        <p class="m-0 mb-2 text-warning">{{ t.mentions.failed }}</p>
        <UButton color="neutral" variant="outline" @click="search.ask">{{ t.retry }}</UButton>
      </div>
    </div>
  </BottomSheet>
</template>
