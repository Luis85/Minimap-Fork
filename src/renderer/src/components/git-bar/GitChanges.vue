<script setup lang="ts">
/**
 * „Änderungen“ in der Git-Leiste (git/06): die Dateien im Arbeitsordner, nur
 * lesend. Eine laufende Operation steht als Wort darüber; Konflikte zuerst,
 * dann „Vorgemerkt“ und „Geändert“, getrennt nur, wenn etwas vorgemerkt ist.
 * Ein Klick öffnet den Diff im Feld. Platz für Knöpfe am Kopf (`actions`).
 */
import { computed } from 'vue'
import { sameDiffTarget, type GitDiffTarget } from '../../../../shared/git/git-bar'
import type { WorkingState } from '../../../../shared/git/working-changes'
import { useMessages } from '../../composables/use-i18n'
import { changeGroups } from '../../git-bar/file-rows'
import { useGitCheckoutStore } from '../../stores/git-checkout'
import GitBarSection from './GitBarSection.vue'
import GitFileRow from './GitFileRow.vue'

const props = defineProps<{ state: WorkingState; shownDiff: GitDiffTarget | undefined }>()
const emit = defineEmits<{ open: [target: GitDiffTarget] }>()

const t = useMessages()
const checkout = useGitCheckoutStore()
const groups = computed(() => changeGroups(props.state.changes))
const operation = computed(() => checkout.checkout?.operation ?? null)
const lists = computed(() =>
  [
    { key: 'conflicts', caption: undefined, rows: groups.value.conflicts },
    { key: 'staged', caption: t.value.gitBar.changes.staged, rows: groups.value.staged },
    {
      key: 'unstaged',
      caption: groups.value.staged.length > 0 ? t.value.gitBar.changes.unstaged : undefined,
      rows: groups.value.unstaged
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
    <template #actions><slot name="actions"></slot></template>
    <p v-if="operation" class="operation">{{ t.gitBar.changes.operation[operation] }}</p>
    <p v-if="state.changes.length === 0" class="clean">{{ t.gitBar.changes.clean }}</p>
    <template v-for="list in lists" :key="list.key">
      <p v-if="list.caption" class="group">{{ list.caption }}</p>
      <ul class="files" :class="`files-${list.key}`">
        <GitFileRow
          v-for="row in list.rows"
          :key="row.key"
          :row="row"
          :current="current(row.target)"
          @open="emit('open', row.target)"
        />
      </ul>
    </template>
  </GitBarSection>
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
  margin: 0;
  padding: 4px 16px 2px;
  color: var(--hidden);
  font-size: var(--text-s);
}

.clean {
  margin: 0;
  padding: 0 22px 4px;
  color: var(--hidden);
  font-size: var(--text-s);
}
</style>
