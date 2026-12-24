<script setup lang="ts">
/**
 * Die Bahn eines offenen Releases (D14): Version, Name, Status, Zieldatum und Fortschritt als Wort, darunter die
 * Einträge des Umfangs als Karten. Die Version öffnet die Seite des Releases.
 */
import { computed } from 'vue'
import { releaseProgress } from '../../../../../shared/releases/scope'
import { useMessages } from '../../../composables/use-i18n'
import { formatDay } from '../../../costs/format'
import { useWorkflowNavigationStore } from '../../../stores/workflow-navigation'
import { emptyWord, scopeCards, type ReleaseSource, type ShownRelease } from '../../../workflow/releases-view'
import AppIcon from '../../ui/AppIcon.vue'
import ReleaseProblems from './ReleaseProblems.vue'
import ReleaseProgress from './ReleaseProgress.vue'
import ScopeCard from './ScopeCard.vue'

const props = defineProps<{ entry: ShownRelease; source: ReleaseSource }>()

const navigation = useWorkflowNavigationStore()
const t = useMessages()
const release = computed(() => props.entry.release)
const cards = computed(() => scopeCards(release.value, props.source))
const progress = computed(() => releaseProgress(release.value, props.source))
const date = computed(() =>
  release.value.plannedReleaseDate
    ? formatDay(release.value.plannedReleaseDate, 'long')
    : t.value.workflow.releases.noDate
)
</script>

<template>
  <section class="release-lane" :aria-label="[release.version, release.name].filter(Boolean).join(' ')">
    <header>
      <div class="first">
        <button type="button" class="version" @click="navigation.showRelease(entry.fileName)">
          {{ release.version }}<AppIcon name="arrow" class="go" />
        </button>
        <span class="status">{{ t.workflow.releases.status[release.status] }}</span>
      </div>
      <p v-if="release.name" class="name">{{ release.name }}</p>
      <p class="date">{{ date }}</p>
      <ReleaseProgress :progress="progress" :empty="emptyWord(cards)" />
      <ReleaseProblems :problems="entry.problems" />
    </header>
    <ul v-if="cards.length" class="cards">
      <ScopeCard v-for="card in cards" :key="card.key" :card="card" />
    </ul>
  </section>
</template>

<style scoped>
.release-lane {
  display: flex;
  flex: 1 0 224px;
  flex-direction: column;
  max-width: 340px;
  min-height: 0;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-l);
}

header {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px 14px;
}

header p {
  margin: 0;
}

.first {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.version {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  padding: 0;
  color: var(--text);
  font: inherit;
  font-size: var(--text-l);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  text-align: left;
  overflow-wrap: anywhere;
  background: none;
  border: 0;
  cursor: pointer;
}

.version .go {
  flex: none;
  width: 14px;
  height: 14px;
  color: var(--muted);
}

.version:is(:hover, :focus-visible) .go {
  color: var(--accent);
}

.status,
.date {
  color: var(--muted);
  font-size: var(--text-s);
}

.status {
  white-space: nowrap;
}

.name {
  font-size: var(--text-m);
  overflow-wrap: anywhere;
}

.cards {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 8px;
  min-height: 72px;
  margin: 0;
  padding: 10px;
  overflow-y: auto;
  border-top: 1px solid var(--line);
}
</style>
