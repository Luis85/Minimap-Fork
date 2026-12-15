<script setup lang="ts" generic="T">
/**
 * Eine lange Liste in der Ansicht eines Worktrees: zuerst `cap` Einträge, dann
 * „und n weitere“ für den Rest (worktree-management/16). Für die Abschnitte und
 * die Dateien eines Commits (34); die Zeile gibt der Aufrufer im Slot `item`.
 */
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { cappedList } from '../../sessions/worktree-details'

const props = defineProps<{
  items: readonly T[]
  /** Wie viele es insgesamt sind, auch über der Grenze des Hauptprozesses. */
  total: number
  /** So viele zeigt die Liste zuerst. */
  cap: number
  /** Woran eine Zeile hängt, wenn neue dazukommen; ohne Angabe an ihrem Platz. */
  keyOf?: ((item: T) => string) | undefined
}>()
defineSlots<{ item(props: { item: T }): unknown }>()
/** „und n weitere“ ist aufgeklappt. */
const expanded = defineModel<boolean>('expanded', { default: false })

const t = useMessages()
const words = computed(() => t.value.environment.worktree.details)
const part = computed(() => cappedList(props.items, { total: props.total, cap: props.cap, expanded: expanded.value }))
</script>

<template>
  <ul>
    <li v-for="(item, index) in part.shown" :key="keyOf?.(item) ?? index"><slot name="item" :item="item" /></li>
  </ul>
  <button v-if="part.more" type="button" class="more" @click="expanded = true">{{ words.more(part.more) }}</button>
  <p v-else-if="part.beyond" class="more">{{ words.more(part.beyond) }}</p>
</template>
