<script setup lang="ts">
/**
 * Die Zeile der Angaben auf der Karte eines Ordners (RecentCard.vue): an einer Sandbox zuerst ihr Chip, dann Sessions
 * und Status, ihre Änderungen und die Zeit; fehlt der Ordner, nur das. An einer verwaisten stehen Zustand, Änderungen
 * und Worktrees. Was noch nicht bekannt ist, steht nicht da (L3).
 */
import type { RecentEnvironment } from '../../../../shared/environment'
import type { SandboxChangesReply } from '../../../../shared/sandbox/changes'
import type { OrphanedSandbox } from '../../../../shared/sandbox/orphan'
import type { SessionOverview } from '../../../../shared/session'
import { useMessages } from '../../composables/use-i18n'
import { sessionStatusWord, statusHint } from '../../sessions/status'
import { changesText, lossTexts } from '../../start/start-page'
import { formatTime, formatWhen } from '../../util/format'
import SandboxChip from '../ui/SandboxChip.vue'

defineProps<{
  environment: RecentEnvironment
  overview?: SessionOverview | undefined
  changes?: SandboxChangesReply | undefined
  orphan?: OrphanedSandbox | undefined
  /** In der verwaisten arbeitet jemand außerhalb von Minimap. */
  foreign?: boolean
}>()
const t = useMessages()
</script>

<template>
  <span class="card-details">
    <SandboxChip v-if="environment.sandbox" />
    <template v-if="orphan">
      <span class="state-word status-label">
        <span class="status-dot" aria-hidden="true"></span>
        <span class="status-word">{{
          orphan.notDeleted ? t.sandbox.orphan.notDeleted : t.sandbox.orphan.orphaned
        }}</span>
      </span>
      <span v-if="foreign">{{ t.sandbox.orphan.outside }}</span>
      <template v-if="changes">
        <span v-for="text in lossTexts(t, changes)" :key="text" class="changes">{{ text }}</span>
      </template>
    </template>
    <span v-else-if="environment.missing" class="missing-note">{{ t.start.missing }}</span>
    <template v-else>
      <template v-if="overview">
        <span>{{ t.start.sessionCount(overview.count) }}</span>
        <span v-if="overview.status" class="state-word status-label" :title="statusHint(overview.status)">
          <span class="status-dot" aria-hidden="true"></span>
          <span class="status-word">{{ sessionStatusWord(overview.status) }}</span>
        </span>
      </template>
      <span v-if="changes" class="changes">{{ changesText(t, changes) }}</span>
      <time :datetime="new Date(environment.openedAt).toISOString()" :title="formatTime(environment.openedAt)">
        {{ formatWhen(environment.openedAt) }}
      </time>
    </template>
  </span>
</template>

<style scoped>
.card-details {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px 0;
  margin-top: 2px;
  color: var(--muted);
  font-size: var(--text-s);
}

/* Der Punkt zwischen den Angaben entfällt, wenn eine Angabe fehlt. */
.card-details > * + *::before {
  content: '·';
  margin: 0 6px;
  color: var(--hidden);
}

/* Punkt und Wort: `.status-label` und `.status-dot` in sessions/status.css. */
.card-details > .state-word::before {
  margin-right: 1px;
}

.card-details time {
  font-variant-numeric: tabular-nums;
}

.missing-note {
  color: var(--red);
  font-weight: 600;
}
</style>
