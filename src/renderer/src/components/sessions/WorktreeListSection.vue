<script setup lang="ts" generic="T">
/**
 * Eine Liste in der Ansicht eines Worktrees (worktree-management/16) als Abschnitt
 * zum Zuklappen (WorktreeSection.vue) mit Zahl: die Einträge oder ein kurzes Wort, wenn sie leer oder nicht lesbar ist,
 * und „und n weitere“ für den Rest einer langen Liste. Die Zeilen gibt der
 * Aufrufer im Slot `item`; die Dateilisten dazu ihr Suchfeld (`filter`) und „n von m“ (`count`, 30).
 */
import { computed } from 'vue'
import type { WorktreeSectionId } from '../../../../shared/settings'
import { useMessages } from '../../composables/use-i18n'
import { cappedList } from '../../sessions/worktree-details'
import WorktreeSection from './WorktreeSection.vue'

const props = defineProps<{
  section: WorktreeSectionId
  heading: string
  /** `undefined`: Git sagte dazu nichts Lesbares. */
  items: readonly T[] | undefined
  /** Wie viele es von `items` insgesamt sind, auch über der Grenze des Hauptprozesses. */
  total: number
  /** Wie viele Einträge der Abschnitt hat, wenn `items` nur die gefilterten sind. */
  unfiltered?: number
  /** So viele zeigt die Liste zuerst. */
  cap: number
  empty: string
}>()
defineSlots<{ item(props: { item: T }): unknown; filter?(): unknown; count?(): unknown }>()
/** „und n weitere“ ist aufgeklappt. */
const expanded = defineModel<boolean>('expanded', { default: false })

const t = useMessages()
const words = computed(() => t.value.environment.worktree.details)
const part = computed(() =>
  cappedList(props.items ?? [], { total: props.total, cap: props.cap, expanded: expanded.value })
)
</script>

<template>
  <WorktreeSection :section="section" :heading="heading" :count="items && (unfiltered ?? total)">
    <template v-if="$slots['count']" #count><slot name="count"></slot></template>
    <slot name="filter"></slot>
    <p v-if="!items" class="empty">{{ words.unreadable }}</p>
    <p v-else-if="!items.length" class="empty">{{ empty }}</p>
    <ul v-else>
      <li v-for="(item, index) in part.shown" :key="index"><slot name="item" :item="item" /></li>
    </ul>
    <button v-if="part.more" type="button" class="more" @click="expanded = true">{{ words.more(part.more) }}</button>
    <p v-else-if="part.beyond" class="more">{{ words.more(part.beyond) }}</p>
  </WorktreeSection>
</template>
