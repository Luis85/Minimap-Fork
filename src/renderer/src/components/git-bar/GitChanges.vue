<script setup lang="ts">
/**
 * „Änderungen“ in der Git-Leiste (git/06, git-integration/05): die Dateien im
 * Arbeitsordner. Eine laufende Operation steht als Wort darüber; Konflikte
 * zuerst, dann „Vorgemerkt“ und „Geändert“ getrennt (I17). Ein Klick öffnet
 * den Diff im Feld; ＋ und − an Dateien und Gruppen merken ganze Dateien vor
 * oder nehmen sie zurück (I10). Platz für Knöpfe am Kopf (`actions`).
 */
import { computed, shallowRef } from 'vue'
import type { FolderSession } from '../../../../shared/git/main-folder-sessions'
import { sameDiffTarget, type GitDiffTarget } from '../../../../shared/git/git-bar'
import type { WorkingState } from '../../../../shared/git/working-changes'
import { useMessages } from '../../composables/use-i18n'
import { operationHeading } from '../../git-bar/conflict-rules'
import { changeGroups } from '../../git-bar/file-rows'
import { stashOutcomeText } from '../../git-bar/stash-rows'
import { useGitActionsStore } from '../../stores/git-actions'
import { useGitCheckoutStore } from '../../stores/git-checkout'
import { useGitStashesStore } from '../../stores/git-stashes'
import AppIcon from '../ui/AppIcon.vue'
import GitBarSection from './GitBarSection.vue'
import GitDiscardButton from './GitDiscardButton.vue'
import GitDiscardDialog from './GitDiscardDialog.vue'
import GitFileRow from './GitFileRow.vue'
import GitStageButton from './GitStageButton.vue'
import GitStashCreateDialog from './GitStashCreateDialog.vue'

const props = defineProps<{ state: WorkingState; shownDiff: GitDiffTarget | undefined }>()
const emit = defineEmits<{ open: [target: GitDiffTarget] }>()

const t = useMessages()
const checkout = useGitCheckoutStore()
const actions = useGitActionsStore()
const stashes = useGitStashesStore()
const stashDialog = shallowRef<{ sessions: FolderSession[]; error?: string }>()
const hasUntracked = computed(() => props.state.changes.some((file) => file.change === 'untracked'))

async function openStashDialog(): Promise<void> {
  if (props.state.changes.length === 0 || actions.running) return
  const sessions = actions.needsGuard({ kind: 'stash-push' }) ? await actions.sessionsInFolder() : []
  stashDialog.value = { sessions }
}

async function submitStash(message: string): Promise<void> {
  const result = await stashes.create(message)
  if (result.ok) {
    stashDialog.value = undefined
    return
  }
  if (stashDialog.value) {
    const word = stashOutcomeText(result.reason)
    stashDialog.value = {
      ...stashDialog.value,
      error: result.gitMessage ? `${word} — ${result.gitMessage}` : word
    }
  }
}
const groups = computed(() => changeGroups(props.state.changes))
const operation = computed(() => checkout.checkout?.operation ?? null)
const operationText = computed(() =>
  operation.value ? operationHeading(operation.value, groups.value.conflicts.length) : undefined
)
/** `mode`: ＋ oder − an den Dateien und am Kopf der Gruppe (git-integration/05); Konflikte mit ＋ je Datei (I23). */
const lists = computed(() =>
  [
    {
      key: 'conflicts',
      caption: t.value.gitConflicts.groupTitle,
      rows: groups.value.conflicts,
      mode: 'stage' as const,
      groupActions: false,
      resolve: true
    },
    {
      key: 'staged',
      caption: t.value.gitBar.changes.staged,
      rows: groups.value.staged,
      mode: 'unstage' as const,
      groupActions: true,
      resolve: false
    },
    {
      key: 'unstaged',
      caption: t.value.gitBar.changes.unstaged,
      rows: groups.value.unstaged,
      mode: 'stage' as const,
      groupActions: true,
      resolve: false
    }
  ].filter(({ rows }) => rows.length > 0)
)
const current = (target: GitDiffTarget) => !!props.shownDiff && sameDiffTarget(props.shownDiff, target)
</script>

<template>
  <GitBarSection
    section="changes"
    :title="t.gitBar.changes.title"
    :count="state.changes.length > 0 ? state.changes.length : undefined"
  >
    <template #actions>
      <button
        type="button"
        class="icon-button"
        :disabled="state.changes.length === 0 || !!actions.running"
        :aria-label="t.gitStashes.create.button"
        :title="t.gitStashes.create.button"
        @click="openStashDialog"
      >
        <AppIcon name="archive" />
      </button>
      <slot name="actions"></slot>
    </template>
    <p v-if="operationText" class="operation">{{ operationText }}</p>
    <p v-if="!operation && state.changes.length === 0" class="clean">{{ t.gitBar.changes.clean }}</p>
    <template v-for="list in lists" :key="list.key">
      <div v-if="list.caption" class="group" :class="`group-${list.key}`">
        <span class="caption">{{ list.caption }}</span>
        <span class="count">{{ list.rows.length }}</span>
        <span v-if="list.groupActions" class="group-actions">
          <GitDiscardButton v-if="list.key === 'unstaged'" :rows="list.rows" all />
          <GitStageButton :rows="list.rows" :mode="list.mode" all />
        </span>
      </div>
      <ul class="files" :class="`files-${list.key}`">
        <GitFileRow
          v-for="row in list.rows"
          :key="row.key"
          :row="row"
          :current="current(row.target)"
          @open="emit('open', row.target)"
        >
          <template #actions
            ><GitDiscardButton v-if="list.key === 'unstaged'" :rows="[row]" /><GitStageButton
              :rows="[row]"
              :mode="list.mode"
              :resolve="list.resolve"
          /></template>
        </GitFileRow>
      </ul>
    </template>
  </GitBarSection>
  <GitStashCreateDialog
    v-if="stashDialog"
    :changes-count="state.changes.length"
    :has-untracked="hasUntracked"
    :sessions="stashDialog.sessions"
    :busy="!!actions.running"
    :error="stashDialog.error"
    @close="stashDialog = undefined"
    @submit="submitStash"
  />
  <GitDiscardDialog />
</template>

<style scoped>
.files {
  margin: 0;
  padding: 0 8px;
}

.operation {
  display: flex;
  align-items: center;
  min-height: 26px;
  margin: 0 8px 4px;
  padding: 0 8px;
  color: var(--amber);
  font-size: var(--text-s);
  font-weight: 600;
}

.group {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 24px;
  margin: 0;
  padding: 2px 8px 0 16px;
  color: var(--hidden);
  font-size: var(--text-s);
}

.group .count {
  font-variant-numeric: tabular-nums;
}

/* „Alle vormerken“ und „Alle zurücknehmen“ beim Überfahren; mit der Tastatur erreichbar (I17). */
.group-actions {
  display: flex;
  margin-left: auto;
  opacity: 0;
}

.group:is(:hover, :focus-within) .group-actions {
  opacity: 1;
}

.clean {
  margin: 0;
  padding: 0 22px 4px;
  color: var(--hidden);
  font-size: var(--text-s);
}
</style>
