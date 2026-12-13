<script setup lang="ts">
/**
 * Der Diff einer Datei aus der Git-Leiste in einem Feld (git/06): Kopfzeile
 * mit Name, Ordner, Herkunft (Commit oder Arbeitsordner) und Zeilen, darunter
 * die Zeilen mit Nummern alt und neu. Hinzugefügt auf grünem Grund mit grünem
 * ＋, entfernt auf rotem mit rotem − (git-integration I20); das Zeichen sagt es
 * auch ohne Farbe. Nur lesend.
 */
import { computed, shallowRef, watch } from 'vue'
import type { PaneId } from '../../../../shared/pane'
import { diffLinesOf, type DiffView } from '../../../../shared/git/diff-lines'
import type { GitBarReason, GitDiffTarget } from '../../../../shared/git/git-bar'
import { api } from '../../app/api'
import { useMessages } from '../../composables/use-i18n'
import { usePaneHandle } from '../../composables/use-pane-handle'
import { reportError } from '../../errors/report-error'
import { shortHash } from '../../git-bar/commit-labels'
import { splitPath } from '../../git-bar/file-rows'
import { latest } from '../../util/latest'
import { useViewStore } from '../../stores/view'
import LoadingNotice from '../ui/LoadingNotice.vue'
import PaneActions from '../frame/PaneActions.vue'

const props = defineProps<{ pane: PaneId; target: GitDiffTarget }>()

type DiffRead =
  | { kind: 'reading' }
  | { kind: 'read'; view: DiffView; truncated: boolean }
  | { kind: 'failed'; reason: GitBarReason }

const t = useMessages()
const mainView = useViewStore()
const handle = usePaneHandle(() => props.pane)
const active = computed(() => mainView.isSplit && mainView.activePane === props.pane)
const read = shallowRef<DiffRead>({ kind: 'reading' })
const next = latest()

const parts = computed(() => splitPath(props.target.path))
const origin = computed(() => {
  const target = props.target
  if (target.kind === 'commit') return shortHash(target.hash)
  if (target.kind === 'stash') return t.value.gitStashes.diffOrigin(target.index)
  return target.kind === 'staged'
    ? `${t.value.gitBar.diff.working} · ${t.value.gitBar.diff.staged}`
    : t.value.gitBar.diff.working
})
const counts = computed(() => {
  if (read.value.kind !== 'read') return undefined
  const lines = read.value.view.hunks.flatMap((hunk) => hunk.lines)
  return {
    added: lines.filter(({ kind }) => kind === 'added').length,
    removed: lines.filter(({ kind }) => kind === 'removed').length
  }
})

async function load(target: GitDiffTarget): Promise<void> {
  const current = next()
  let answer: DiffRead
  try {
    const result = await api.gitBar.diff(target)
    answer = result.ok
      ? { kind: 'read', view: diffLinesOf(result.patch), truncated: result.truncated }
      : { kind: 'failed', reason: result.reason }
  } catch (error) {
    reportError('Diff der Git-Leiste lesen', error)
    answer = { kind: 'failed', reason: 'git' }
  }
  if (current()) read.value = answer
}

watch(
  () => props.target,
  (target) => void load(target),
  { immediate: true }
)
</script>

<template>
  <div class="git-diff">
    <header class="bar" :class="{ 'active-pane': active }" v-bind="handle">
      <div class="identity">
        <h1 class="title truncate">
          <bdi>{{ parts.name }}</bdi>
        </h1>
        <p class="facts truncate">
          <span v-if="parts.folder" class="fact mono">{{ parts.folder }}</span>
          <span v-if="target.from" class="fact mono">{{ target.from }} →</span>
          <span class="fact mono">{{ origin }}</span>
          <span v-if="counts" class="fact mono">+{{ counts.added }} −{{ counts.removed }}</span>
        </p>
      </div>
      <PaneActions :pane="pane" />
    </header>
    <div class="diff" tabindex="0" :aria-label="target.path">
      <LoadingNotice v-if="read.kind === 'reading'" class="placeholder" :label="t.gitBar.loading" />
      <p v-else-if="read.kind === 'failed'" class="placeholder">{{ t.gitBar.reasons[read.reason] }}</p>
      <p v-else-if="read.view.binary" class="placeholder">{{ t.gitBar.diff.binary }}</p>
      <p v-else-if="read.view.hunks.length === 0" class="placeholder">{{ t.gitBar.diff.empty }}</p>
      <table v-else>
        <tbody v-for="(hunk, at) in read.view.hunks" :key="at">
          <tr class="hunk">
            <td class="number"></td>
            <td class="number"></td>
            <td class="mark"></td>
            <td class="text">{{ hunk.header }}</td>
          </tr>
          <tr v-for="(line, row) in hunk.lines" :key="row" :class="line.kind">
            <td class="number">{{ line.old ?? '' }}</td>
            <td class="number">{{ line.new ?? '' }}</td>
            <td class="mark">
              <template v-if="line.kind === 'added'"
                ><span aria-hidden="true">＋</span
                ><span class="visually-hidden">{{ t.gitBar.diff.added }}</span></template
              >
              <template v-else-if="line.kind === 'removed'"
                ><span aria-hidden="true">−</span
                ><span class="visually-hidden">{{ t.gitBar.diff.removed }}</span></template
              >
            </td>
            <td class="text">{{ line.text }}</td>
          </tr>
        </tbody>
      </table>
      <p v-if="read.kind === 'read' && read.truncated" class="placeholder">{{ t.gitBar.diff.truncated }}</p>
    </div>
  </div>
</template>

<style scoped>
.git-diff {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  background: var(--base);
  container-type: inline-size;
}

/* Wie die Kopfzeile eines leeren Feldes (EmptyPane.vue). */
.bar {
  box-sizing: border-box;
  display: flex;
  flex: 0 0 var(--header-height, 62px);
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  min-width: 0;
  padding: 0 12px;
  overflow: hidden;
  border-bottom: 1px solid var(--line);
  background: var(--sidebar);
}

.bar.active-pane {
  background: var(--accent-bg);
  box-shadow: inset 0 2px var(--accent);
}

.identity {
  min-width: 0;
}

.title {
  margin: 0;
  font-size: var(--text-l);
  font-weight: 670;
  line-height: 1.3;
}

.facts {
  display: flex;
  gap: 6px;
  margin: 3px 0 0;
  color: var(--muted);
  font-size: var(--text-s);
}

.fact + .fact::before {
  margin-inline-end: 6px;
  content: '·';
}

.mono {
  font-family: var(--mono);
}

.diff {
  flex: 1;
  min-height: 0;
  padding: 8px 0 24px;
  overflow: auto;
  font: var(--text-s) / 1.6 var(--mono);
}

.diff:focus-visible {
  outline-offset: -2px;
}

table {
  min-width: 100%;
  border-collapse: collapse;
}

td {
  padding: 0 10px;
  white-space: pre;
  vertical-align: top;
}

.number {
  width: 1%;
  min-width: 46px;
  color: var(--hidden);
  text-align: right;
  user-select: none;
  font-variant-numeric: tabular-nums;
}

.mark {
  width: 1%;
  padding: 0 4px;
  color: var(--hidden);
  user-select: none;
}

.added {
  background: var(--diff-added-bg);
}

.added .mark {
  color: var(--green);
}

.removed {
  background: var(--diff-removed-bg);
}

.removed .mark {
  color: var(--red);
}

.hunk td {
  padding-top: 10px;
  padding-bottom: 4px;
  color: var(--hidden);
}

.placeholder {
  margin: 0;
  padding: 24px;
  color: var(--muted);
  font-family: var(--sans);
}
</style>
