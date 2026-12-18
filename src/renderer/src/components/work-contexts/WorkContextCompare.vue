<script setup lang="ts">
/**
 * Zwei Fassungen eines Arbeitsstands vergleichen und wiederherstellen (M15, Ticket 56; Clickdummy
 * 07): beide Versionen frei wählbar, je mit Urheber und Zeitpunkt, die Unterschiede je Abschnitt mit
 * beiden Texten nebeneinander, im schmalen Feld untereinander (Container Query auf `.compare`). Ist
 * die zweite Version die gesehene aktuelle, lässt sich die erste ganz, je Abschnitt oder je Eintrag
 * wiederherstellen; es entsteht eine neue Version, gleichzeitig Geändertes wird zum Konflikt.
 * Ein heute privater Abschnitt erscheint nur mit „Privat“, ohne Text (D25, S-37; Clickdummy 07).
 */
import { computed, ref, watch } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useWorkContextStructureStore } from '../../stores/work-context-structure'
import { useWorkContextVersionsStore } from '../../stores/work-context-versions'
import { formatWhen } from '../../util/format'
import { comparisonView } from '../../work-contexts/versions'
import { sectionName as nameOf } from '../../work-contexts/sections'
import { released } from '../../../../shared/work-contexts/base-context'
import type { EntryDifference, RestoreSelection } from '../../../../shared/work-contexts/history'
import type { WorkContextRevision } from '../../../../shared/work-contexts/model'

const props = defineProps<{ id: string; revisions: readonly number[] }>()
const emit = defineEmits<{ close: [] }>()

const t = useMessages()
const text = computed(() => t.value.workContextVersions)
const store = useWorkContextVersionsStore()

const compared = computed(() => (store.compared?.id === props.id ? store.compared : undefined))
const view = computed(() => compared.value && comparisonView(compared.value.comparison))
const from = computed(() => compared.value?.comparison.from)
const to = computed(() => compared.value?.comparison.to)
/** Wiederherstellen nur auf die Version, die beim Vergleich aktuell war, und nur aus einer älteren. */
const restorable = computed(
  () =>
    !!compared.value &&
    !!from.value &&
    to.value?.revision === compared.value.base &&
    from.value.revision < to.value.revision
)
const scope = ref('')
watch(
  () => view.value?.sections.map(({ key }) => key).join(),
  () => {
    if (!view.value?.sections.some(({ key }) => key === scope.value)) scope.value = ''
  }
)

const version = (revision: number | undefined) => (revision === undefined ? '' : text.value.version(revision))
const structure = useWorkContextStructureStore()
/** Der Name wie im Editor (Ticket 54); ohne Zeile in der Struktur der Schlüssel als eigener Abschnitt. */
function sectionName(key: string): string {
  const layout = structure.layouts[props.id]?.find(({ section }) => section === key)
  return nameOf(layout ?? { section: key, kind: 'custom' }, t.value.workContextStructure.kinds)
}
/** Nach den heutigen Rechten privat; ungeladene Rechte markieren nichts. */
function hidden(key: string): boolean {
  const rights = structure.access[props.id]?.sections
  return !!rights && !released(rights, key)
}
function origin(revision: WorkContextRevision | undefined): string {
  if (!revision) return text.value.loading
  const words = t.value.workContextConflicts
  const who = revision.author ?? (revision.origin === 'user' ? words.you : words.origins[revision.origin])
  return [who, formatWhen(revision.created), revision.sourceSession].filter(Boolean).join(' · ')
}
function shown(value: string | null): string {
  if (value === null) return text.value.missing
  return value === '' ? text.value.empty : value
}
const status = computed(() => {
  if (!view.value) return text.value.loading
  return view.value.count ? text.value.differences(view.value.count) : text.value.identical
})

function pick(side: 'from' | 'to', event: Event): void {
  const value = Number((event.target as HTMLSelectElement).value)
  if (!from.value || !to.value) return
  const pair = side === 'from' ? [value, to.value.revision] : [from.value.revision, value]
  void store.compare(props.id, pair[0]!, pair[1]!)
}
async function restore(selection: RestoreSelection): Promise<void> {
  const seen = compared.value
  if (!seen || !from.value || !restorable.value) return
  await store.restore(props.id, seen.base, from.value.revision, selection)
}
const restoreScope = () => restore(scope.value ? { sections: [scope.value] } : {})
const restoreEntry = (entry: EntryDifference) => restore({ entries: [entry.id] })
</script>

<template>
  <section class="compare" aria-labelledby="work-context-compare">
    <header class="head">
      <h3 id="work-context-compare" tabindex="-1">{{ text.compareHeading }}</h3>
      <span class="state" role="status">{{ status }}</span>
      <button type="button" class="button small close" @click="emit('close')">{{ text.close }}</button>
    </header>
    <div v-if="from && to && view" class="body">
      <div class="pair picks">
        <label class="side">
          <span class="caption">{{ text.first }}</span>
          <select :value="from.revision" @change="pick('from', $event)">
            <option v-for="revision in revisions" :key="revision" :value="revision">{{ version(revision) }}</option>
          </select>
          <span class="origin">{{ origin(from) }}</span>
        </label>
        <label class="side">
          <span class="caption">{{ text.second }}</span>
          <select :value="to.revision" @change="pick('to', $event)">
            <option v-for="revision in revisions" :key="revision" :value="revision">{{ version(revision) }}</option>
          </select>
          <span class="origin">{{ origin(to) }}</span>
        </label>
      </div>
      <article v-if="view.title" class="difference">
        <h4>{{ text.name }} <span class="kind">{{ text.kinds.changed }}</span></h4>
        <div class="pair">
          <div class="side">
            <span class="caption">{{ version(from.revision) }}</span>
            <p class="copy">{{ view.title.from }}</p>
          </div>
          <div class="side">
            <span class="caption">{{ version(to.revision) }}</span>
            <p class="copy">{{ view.title.to }}</p>
          </div>
        </div>
      </article>
      <section v-for="section in view.sections" :key="section.key" class="section">
        <h4>
          {{ sectionName(section.key)
          }}<template v-if="hidden(section.key)"> · {{ t.workContextStructure.rights.roles.private }}</template>
        </h4>
        <article
          v-for="entry in hidden(section.key) ? [] : section.entries"
          :key="entry.id"
          class="difference"
          :data-entry-id="entry.id"
        >
          <span class="kind">{{ text.kinds[entry.kind] }}</span>
          <div class="pair">
            <div class="side">
              <span class="caption">{{ version(from.revision) }}</span>
              <p class="copy" :class="{ none: entry.from === null }">{{ shown(entry.from) }}</p>
            </div>
            <div class="side">
              <span class="caption">{{ version(to.revision) }}</span>
              <p class="copy" :class="{ none: entry.to === null }">{{ shown(entry.to) }}</p>
            </div>
          </div>
          <button
            v-if="restorable"
            type="button"
            class="button small restore-entry"
            :disabled="store.restoring"
            @click="restoreEntry(entry)"
          >
            {{ text.restoreEntry }}
          </button>
        </article>
      </section>
      <div v-if="restorable && view.count" class="restore">
        <label class="scope">
          <span class="caption">{{ text.scope }}</span>
          <select v-model="scope">
            <option value="">{{ text.whole }}</option>
            <option v-for="section in view.sections" :key="section.key" :value="section.key">
              {{ sectionName(section.key) }}
            </option>
          </select>
        </label>
        <button type="button" class="button primary restore-scope" :disabled="store.restoring" @click="restoreScope">
          {{ store.restoring ? text.restoring : text.restoreVersion(version(from.revision)) }}
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.compare {
  container-type: inline-size;
  display: grid;
  gap: 10px;
  padding: 12px;
  border: 1px solid var(--line);
  border-radius: 8px;
}

.head {
  display: flex;
  gap: 10px;
  align-items: baseline;
}

.head h3 {
  flex: 1;
  margin: 0;
  font-size: var(--text-m);
}

.body,
.section,
.difference,
.side {
  display: grid;
  gap: 6px;
}

.difference .side {
  align-content: start;
  gap: 2px;
}

.section h4,
.difference h4 {
  margin: 0;
  font-size: var(--text-s);
}

.state,
.caption,
.origin,
.kind {
  color: var(--muted);
  font-size: var(--text-s);
}

/* Beide Fassungen gleich breit nebeneinander. */
.pair {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.copy {
  margin: 0;
  padding: 6px 8px;
  border: 1px solid var(--line);
  border-radius: 6px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.copy.none {
  color: var(--muted);
}

.restore-entry {
  justify-self: start;
}

.restore {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: end;
}

.scope {
  display: grid;
  gap: 4px;
}

/* Im schmalen Feld stehen die Fassungen untereinander. */
@container (max-width: 520px) {
  .pair {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
