<script setup lang="ts">
/**
 * Die Zeile unter dem Namen in der Ansicht eines Worktrees (WorktreeTop.vue):
 * Zustand in Faktenwörtern · Besitzer · `Branch ← Basis` (worktree-management/28).
 * Vor dem ersten Lesen nur „Zustand unbekannt“. Beim Hauptordner (Q29) nur der Branch.
 */
import { computed } from 'vue'
import type { WorktreeView } from '../../../../shared/git/worktrees'
import { useMessages } from '../../composables/use-i18n'
import { worktreeFactWords } from '../../sessions/worktree-facts'
import { ownerParts } from '../../sessions/worktree-list'
import { useWorkflowStateStore } from '../../stores/workflow-state'

const props = defineProps<{
  /** Der Hauptordner statt eines Worktrees. */
  main: boolean
  /** Der Worktree; fehlt er, ist er noch nicht gelesen. */
  worktree: WorktreeView | undefined
  branch: string
}>()

const t = useMessages()
const workflow = useWorkflowStateStore()

const facts = computed(() =>
  props.main ? [] : worktreeFactWords(props.worktree, props.worktree && workflow.ticketProgressOf(props.worktree.owner))
)
const owner = computed(() =>
  props.worktree
    ? ownerParts(props.worktree.owner, (id) => workflow.features.find((one) => one.id === id)?.title)
    : undefined
)
const base = computed(() => props.worktree?.base ?? '')
</script>

<template>
  <p class="meta">
    <template v-for="(fact, index) in facts" :key="fact.kind">
      <span v-if="index" class="separator" aria-hidden="true">·</span>
      <span class="state" :class="{ missing: fact.kind === 'missing' }">{{ fact.text }}</span>
    </template>
    <template v-if="worktree">
      <span class="separator" aria-hidden="true">·</span>
      <span class="owner">
        {{ owner?.feature ?? t.sidebar.worktreeList.noOwner }}
        <span v-if="owner?.number" class="number">{{ owner.number }}</span>
      </span>
      <span v-if="branch" class="separator" aria-hidden="true">·</span>
    </template>
    <bdi v-if="branch" class="mono branch">{{ branch }}</bdi>
    <template v-if="base">
      <span class="separator">←</span>
      <bdi class="mono base">{{ base }}</bdi>
    </template>
  </p>
</template>

<style scoped>
.meta {
  margin: 0 0 17px;
  color: var(--muted);
  font-size: var(--text-m);
  overflow-wrap: anywhere;
}

.separator {
  margin-inline: 6px;
}

.state {
  color: var(--text);
  font-weight: 600;
}

.state.missing {
  color: var(--red);
}

.number {
  color: var(--hidden);
  font-family: var(--mono);
}

.mono {
  font-family: var(--mono);
  font-size: var(--text-s);
}
</style>
