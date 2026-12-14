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
import { useOverlayEscape } from '../../composables/use-overlay-escape'
import { usePaneHandle } from '../../composables/use-pane-handle'
import { reportError } from '../../errors/report-error'
import { shortHash } from '../../git-bar/commit-labels'
import { splitPath } from '../../git-bar/file-rows'
import { latest } from '../../util/latest'
import { useViewStore } from '../../stores/view'
import LoadingNotice from '../ui/LoadingNotice.vue'
import PaneActions from '../frame/PaneActions.vue'
import GitDiffTable from './GitDiffTable.vue'
import '../frame/pane-bar.css'

const props = defineProps<{ pane: PaneId; target: GitDiffTarget }>()

type DiffRead =
  | { kind: 'reading' }
  | { kind: 'read'; view: DiffView; truncated: boolean }
  | { kind: 'failed'; reason: GitBarReason }

const t = useMessages()
const mainView = useViewStore()
const handle = usePaneHandle(() => props.pane)
useOverlayEscape(() => props.pane)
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
const facts = computed(() =>
  [
    parts.value.folder || undefined,
    props.target.from ? `${props.target.from} →` : undefined,
    origin.value,
    counts.value ? `+${counts.value.added} −${counts.value.removed}` : undefined
  ].filter((item): item is string => item !== undefined)
)
const placeholderText = computed(() => {
  const state = read.value
  if (state.kind === 'failed') return t.value.gitBar.reasons[state.reason]
  if (state.kind !== 'read') return undefined
  if (state.view.binary) return t.value.gitBar.diff.binary
  if (state.view.hunks.length === 0) return t.value.gitBar.diff.empty
  return undefined
})
const diffView = computed(() => (read.value.kind === 'read' ? read.value.view : undefined))
const truncated = computed(() => read.value.kind === 'read' && read.value.truncated)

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
  <div class="pane-shell git-diff">
    <header class="bar" :class="{ 'active-pane': active }" v-bind="handle">
      <div class="identity">
        <h1 class="title truncate">
          <bdi>{{ parts.name }}</bdi>
        </h1>
        <p class="facts truncate">
          <span v-for="fact in facts" :key="fact" class="fact mono">{{ fact }}</span>
        </p>
      </div>
      <PaneActions :pane="pane" />
    </header>
    <div class="diff" tabindex="0" :aria-label="target.path">
      <LoadingNotice v-if="read.kind === 'reading'" class="placeholder" :label="t.gitBar.loading" />
      <p v-else-if="placeholderText" class="placeholder">{{ placeholderText }}</p>
      <GitDiffTable v-else-if="diffView" :view="diffView" />
      <p v-if="truncated" class="placeholder">{{ t.gitBar.diff.truncated }}</p>
    </div>
  </div>
</template>

<style scoped>
.git-diff {
  container-type: inline-size;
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

.placeholder {
  margin: 0;
  padding: 24px;
  color: var(--muted);
  font-family: var(--sans);
}
</style>
