<script setup lang="ts">
/**
 * „Stashes“ in der Git-Leiste (git-integration/10, I15, I17): eigener
 * zuklappbarer Abschnitt zwischen „Änderungen“ und „Verlauf“. Listet alle
 * Stashes mit Index, Nachricht, Branch und Zeit; ein Klick öffnet darunter die
 * Aktionen und die Dateien mit Diff im Feld. Ein Scheitern (etwa Konflikte)
 * steht als Wort darüber.
 */
import { computed } from 'vue'
import type { GitDiffTarget } from '../../../../shared/git/git-bar'
import { useMessages } from '../../composables/use-i18n'
import { stashBranchLabel, stashLabel, stashOutcomeText } from '../../git-bar/stash-rows'
import { useGitActionsStore } from '../../stores/git-actions'
import { useGitStashesStore } from '../../stores/git-stashes'
import { formatTime, formatWhen } from '../../util/format'
import LoadingNotice from '../ui/LoadingNotice.vue'
import GitBarSection from './GitBarSection.vue'
import GitStashDetails from './GitStashDetails.vue'

defineProps<{ shownDiff: GitDiffTarget | undefined }>()
const emit = defineEmits<{ open: [target: GitDiffTarget] }>()

const t = useMessages()
const stashes = useGitStashesStore()
const actions = useGitActionsStore()

const list = computed(() => (stashes.read.kind === 'read' ? stashes.read.stashes : undefined))
const count = computed(() => (list.value && list.value.length > 0 ? list.value.length : undefined))
const isOpen = (hash: string): boolean => stashes.selected?.hash === hash
</script>

<template>
  <GitBarSection section="stashes" :title="t.gitStashes.title" :count="count">
    <p v-if="stashes.outcome" class="outcome" role="status">
      <span class="outcome-word">{{ stashOutcomeText(stashes.outcome.reason) }}</span>
      <span v-if="stashes.outcome.gitMessage" class="outcome-detail">{{ stashes.outcome.gitMessage }}</span>
    </p>
    <LoadingNotice v-if="stashes.read.kind === 'reading'" class="loading" :label="t.gitBar.loading" />
    <p v-else-if="stashes.read.kind === 'failed'" class="empty">{{ t.gitBar.reasons[stashes.read.reason] }}</p>
    <p v-else-if="list && list.length === 0" class="empty">{{ t.gitStashes.none }}</p>
    <ul v-else-if="list" class="stashes">
      <li v-for="stash in list" :key="stash.hash" class="stash-item">
        <button
          type="button"
          class="stash-row"
          :class="{ open: isOpen(stash.hash) }"
          :aria-expanded="isOpen(stash.hash)"
          :title="stashLabel(stash)"
          @click="stashes.toggleStash(stash)"
        >
          <span class="ref-name">{{ stash.index }}</span>
          <span class="subject">{{ stashLabel(stash) }}</span>
          <span class="on">{{ stashBranchLabel(stash) }}</span>
          <time class="when" :datetime="new Date(stash.time).toISOString()" :title="formatTime(stash.time)">
            {{ formatWhen(stash.time) }}
          </time>
        </button>
        <GitStashDetails
          v-if="isOpen(stash.hash) && stashes.selected"
          :stash="stash"
          :read="stashes.selected.read"
          :shown-diff="shownDiff"
          :busy="!!actions.running"
          @open="emit('open', $event)"
          @apply="stashes.apply(stash)"
          @pop="stashes.pop(stash)"
          @drop="stashes.drop(stash)"
        />
      </li>
    </ul>
  </GitBarSection>
</template>

<style scoped>
.stashes {
  margin: 0;
  padding: 0 8px;
  list-style: none;
}

.stash-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 26px;
  padding: 0 8px;
  color: var(--text);
  background: none;
  border: 0;
  border-radius: var(--radius-s);
  font-size: var(--text-m);
  text-align: left;
  cursor: pointer;
}

.stash-row:hover,
.stash-row.open {
  background: var(--hover);
}

.stash-row:focus-visible {
  outline-offset: -2px;
}

.ref-name {
  flex: none;
  color: var(--hidden);
  font: var(--text-s) var(--mono);
  font-variant-numeric: tabular-nums;
}

.subject {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.on {
  flex: 0 1 auto;
  min-width: 0;
  max-width: 36%;
  overflow: hidden;
  color: var(--hidden);
  font: var(--text-s) var(--mono);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.when {
  flex: none;
  color: var(--hidden);
  font-size: var(--text-s);
}

.outcome {
  margin: 0 8px 6px;
  padding: 6px 8px;
  color: var(--red);
  background: var(--hover);
  border-radius: var(--radius-s);
  font-size: var(--text-s);
}

.outcome-word {
  display: block;
  font-weight: 600;
}

.outcome-detail {
  display: block;
  margin-top: 2px;
  color: var(--muted);
  font-family: var(--mono);
  overflow-wrap: anywhere;
}

.empty {
  margin: 0;
  padding: 0 22px 4px;
  color: var(--hidden);
  font-size: var(--text-s);
}

.loading {
  padding: 4px 16px;
  font-size: var(--text-s);
}
</style>
