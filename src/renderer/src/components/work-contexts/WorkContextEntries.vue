<script setup lang="ts">
/**
 * Die Einträge eines Arbeitsstands im Editor (M15, Ticket 53, 54): die Abschnitte in der Folge der
 * Struktur, auch leere, je lesbar mit Stift oder zum Bearbeiten geöffnet (`WorkContextSection.vue`).
 * Ein Abschnitt mit geändertem Eintrag im Entwurf bleibt offen (`sectionEditing`). Darunter die
 * gesicherten Entwürfe anderer Fenster; einer, dessen neuere Fassung ein Verwerfen überstand, trägt das als Wort und lässt
 * sich auch gleich verwerfen (Ticket 118). Jede Eingabe geht in den Entwurf auf der Revision `revision`.
 */
import { computed, ref, watch } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useWorkContextDraftsStore } from '../../stores/work-context-drafts'
import { formatWhen } from '../../util/format'
import { DEFAULT_SECTION, otherDrafts, sectionEditing, type EditorSection } from '../../work-contexts/editor'
import WorkContextSection from './WorkContextSection.vue'

const props = defineProps<{ id: string; revision: number; sections: EditorSection[] }>()

const t = useMessages()
const drafts = useWorkContextDraftsStore()
const text = computed(() => t.value.workContexts.editor)
const others = computed(() => {
  const own = drafts.needsReconciliation(props.id) ? undefined : drafts.drafts[props.id]?.id
  return otherDrafts(drafts.storedDrafts[props.id] ?? [], own)
})
/** Ein Verwerfen dieses Fensters ließ die neuere Fassung eines anderen stehen: Der Nutzer entscheidet. */
const isNewer = (draftId: string): boolean => drafts.newer.includes(draftId)
/** Die Abschnitte, die der Nutzer zum Bearbeiten geöffnet hat; je Stand neu. */
const opened = ref<string[]>([])
watch(
  () => props.id,
  () => (opened.value = [])
)

function toggle(key: string): void {
  opened.value = opened.value.includes(key) ? opened.value.filter((one) => one !== key) : [...opened.value, key]
}
function add(): void {
  const entry = { id: crypto.randomUUID(), section: DEFAULT_SECTION, text: '' }
  drafts.change(props.id, props.revision, { kind: 'add', entry })
}
const nameOf = (section: EditorSection): string => section.name ?? text.value.sections[section.key] ?? section.key
</script>

<template>
  <p v-if="!sections.length" class="notice">{{ text.noEntries }}</p>
  <WorkContextSection
    v-for="section in sections"
    :id="id"
    :key="section.key"
    :revision="revision"
    :section="section"
    :name="nameOf(section)"
    :editing="sectionEditing(section, opened)"
    @toggle="toggle(section.key)"
  />
  <button v-if="!sections.length" type="button" class="button add" @click="add()">{{ text.addEntry }}</button>
  <section v-if="others.length" class="others">
    <h2>{{ text.otherDrafts }}</h2>
    <ul>
      <li v-for="other in others" :key="other.id">
        <span>{{ (isNewer(other.id) ? text.newerFrom : text.draftFrom)(formatWhen(other.saved)) }}</span>
        <button type="button" class="button small" @click="drafts.adopt(id, other.id)">{{ text.adopt }}</button>
        <button v-if="isNewer(other.id)" type="button" class="button small" @click="drafts.discardStored(id, other.id)">
          {{ text.discardNewer }}
        </button>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.add {
  justify-self: start;
}

.others {
  display: grid;
  gap: 8px;
}

.others h2 {
  margin: 0;
  font-size: var(--text-l);
}

.others ul {
  display: grid;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.others li {
  display: flex;
  gap: 10px;
  align-items: center;
}
</style>
