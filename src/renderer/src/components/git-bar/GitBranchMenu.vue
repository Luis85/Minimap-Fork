<script setup lang="ts">
/**
 * Der Branch-Knopf im Kopf der Git-Leiste und sein Menü (git-integration/11,
 * I12, I17–I19): oben „Remote-Branches“ mit Zahl und „Neuer Branch …“, darunter
 * die lokalen Branches mit Mülleimer links, ✓ am aktuellen, ↑↓ zum Upstream,
 * Zeit und Worktree-Sperre.
 */
import { computed, nextTick, ref, useId } from 'vue'
import type { LocalBranch } from '../../../../shared/git/branches'
import type { WorkingState } from '../../../../shared/git/working-changes'
import { useMessages } from '../../composables/use-i18n'
import { usePopupMenu } from '../../composables/use-popup-menu'
import { branchOutcomeText, branchSyncText, localDeleteBlock, sortLocalBranches } from '../../git-bar/branch-rules'
import { useGitActionsStore } from '../../stores/git-actions'
import { useGitBranchesStore } from '../../stores/git-branches'
import { formatWhen } from '../../util/format'
import AppIcon from '../ui/AppIcon.vue'
import LoadingNotice from '../ui/LoadingNotice.vue'

defineProps<{ label: string | undefined; state: WorkingState }>()

const t = useMessages()
const branches = useGitBranchesStore()
const actions = useGitActionsStore()
const menuId = useId()

const root = ref<HTMLElement>()
const toggle = ref<HTMLButtonElement>()
const menuItems = ref<HTMLButtonElement[]>([])

const { open, hide, onToggleKey, onMenuKey } = usePopupMenu(root, toggle, {
  items: () => menuItems.value,
  show: () => void openMenu(true)
})

const info = computed(() => (branches.read.kind === 'read' ? branches.read.info : undefined))
const localList = computed(() => (info.value ? sortLocalBranches(info.value.local) : []))
const remoteCount = computed(() => info.value?.remote.length ?? 0)
const busy = computed(() => !!actions.running)

async function openMenu(focusFirst: boolean): Promise<void> {
  open.value = true
  void branches.load()
  await nextTick()
  if (focusFirst) menuItems.value[0]?.focus()
}

function toggleMenu(): void {
  if (open.value) hide(true)
  else void openMenu(false)
}

function openRemote(): void {
  hide(false)
  branches.openRemoteBranches()
}

function openNew(): void {
  hide(false)
  branches.openNewBranch()
}

function selectBranch(branch: LocalBranch): void {
  if (branch.current || branch.worktree !== null || busy.value) return
  hide(true)
  void branches.switchBranch(branch.name)
}

function deleteLocal(branch: LocalBranch): void {
  if (localDeleteBlock(branch) || busy.value) return
  hide(true)
  void branches.deleteBranch(branch)
}

function branchHint(branch: LocalBranch): string {
  if (branch.worktree !== null) return t.value.gitBranches.inWorktree(branch.worktree)
  const sync = branchSyncText(branch)
  if (branch.current) return sync
  const when = formatWhen(branch.time)
  return sync ? `${sync} · ${when}` : when
}
</script>

<template>
  <div ref="root" class="branch-menu-root">
    <button
      ref="toggle"
      type="button"
      class="branch-button"
      aria-haspopup="menu"
      :aria-expanded="open"
      :aria-controls="menuId"
      :aria-label="label ? `${label} – ${t.gitBranches.menuButton}` : t.gitBranches.menuButton"
      :title="label"
      @click="toggleMenu"
      @keydown="onToggleKey"
    >
      <span class="branch-name truncate">{{ label ?? t.gitBar.label }}</span>
      <AppIcon name="down" class="chevron" />
    </button>

    <div
      v-if="open"
      :id="menuId"
      class="branch-popover"
      role="menu"
      :aria-label="t.gitBranches.menuButton"
      @keydown="onMenuKey"
    >
      <button
        ref="menuItems"
        type="button"
        class="menu-item"
        role="menuitem"
        data-action="remote-branches"
        @click="openRemote"
      >
        <span class="item-label">{{ t.gitBranches.remoteBranches }}</span>
        <span class="item-hint mono">{{ t.gitBranches.remoteCount(remoteCount) }}</span>
      </button>
      <button
        ref="menuItems"
        type="button"
        class="menu-item"
        role="menuitem"
        data-action="new-branch"
        :disabled="busy"
        @click="openNew"
      >
        <span class="item-label">{{ t.gitBranches.newBranch }}</span>
      </button>

      <div class="separator" role="separator"></div>
      <div class="heading">{{ t.gitBranches.localHeading }}</div>

      <p v-if="branches.outcome" class="outcome" role="status">
        <span class="outcome-word">{{ branchOutcomeText(branches.outcome.reason) }}</span>
        <span v-if="branches.outcome.gitMessage" class="outcome-detail">{{ branches.outcome.gitMessage }}</span>
      </p>

      <LoadingNotice v-if="branches.read.kind === 'reading'" class="status-line" :label="t.gitBar.loading" />
      <p v-else-if="branches.read.kind === 'failed'" class="status-line">
        {{ t.gitBar.reasons[branches.read.reason] }}
      </p>
      <p v-else-if="localList.length === 0" class="status-line">{{ t.gitBranches.noLocal }}</p>
      <ul v-else class="branch-list">
        <li v-for="branch in localList" :key="branch.name" class="branch-entry">
          <button
            type="button"
            class="icon-button trash-button"
            :data-delete-branch="branch.name"
            :disabled="busy || !!localDeleteBlock(branch)"
            :aria-label="t.gitBranches.deleteBranchLabel(branch.name)"
            :title="localDeleteBlock(branch) ?? t.gitBranches.deleteBranchLabel(branch.name)"
            @click.stop="deleteLocal(branch)"
          >
            <AppIcon name="trash" />
          </button>
          <button
            ref="menuItems"
            type="button"
            class="menu-item branch-item"
            :class="{ current: branch.current, blocked: branch.worktree !== null }"
            role="menuitem"
            :data-branch="branch.name"
            :disabled="busy || branch.worktree !== null"
            :title="branch.name"
            @click="selectBranch(branch)"
          >
            <span class="mark" aria-hidden="true">{{ branch.current ? '✓' : '' }}</span>
            <span class="item-label mono truncate">{{ branch.name }}</span>
            <span v-if="branchHint(branch)" class="item-hint">{{ branchHint(branch) }}</span>
          </button>
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.branch-menu-root {
  position: relative;
  display: flex;
  flex: 0 1 auto;
  min-width: 0;
}

.branch-button {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  max-width: 100%;
  padding: 2px 6px 2px 4px;
  color: var(--text);
  background: none;
  border: 0;
  border-radius: var(--radius-s);
  cursor: pointer;
}

.branch-button:hover,
.branch-button[aria-expanded='true'] {
  background: var(--hover);
}

.branch-name {
  min-width: 0;
  font: 600 var(--text-m) var(--mono);
}

.chevron {
  flex: none;
  width: 12px;
  height: 12px;
  color: var(--hidden);
}

.branch-popover {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  z-index: 60;
  width: min(320px, calc(100vw - 24px));
  max-height: min(440px, 70vh);
  padding: 4px;
  overflow: auto;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
  box-shadow: var(--shadow-m);
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  min-height: 28px;
  padding: 4px 8px;
  color: var(--text);
  background: none;
  border: 0;
  border-radius: var(--radius-s);
  font-size: var(--text-s);
  text-align: left;
  cursor: pointer;
}

.menu-item:hover:not(:disabled) {
  background: var(--hover);
}

.menu-item:disabled {
  color: var(--hidden);
  cursor: default;
}

.item-label {
  flex: 1 1 auto;
  min-width: 0;
}

.item-hint {
  flex: none;
  color: var(--hidden);
  font-size: var(--text-xs, var(--text-s));
  font-variant-numeric: tabular-nums;
}

.mono {
  font-family: var(--mono);
}

.separator {
  height: 1px;
  margin: 4px 2px;
  background: var(--line);
}

.heading {
  padding: 4px 8px 2px;
  color: var(--hidden);
  font-size: var(--text-xs, var(--text-s));
  font-weight: 600;
}

.branch-list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.branch-entry {
  display: flex;
  align-items: center;
  gap: 2px;
}

.trash-button {
  flex: none;
  width: 24px;
  height: 24px;
  color: var(--muted);
}

.trash-button:hover:not(:disabled) {
  color: var(--red);
}

.trash-button:disabled {
  opacity: 0.35;
}

.trash-button :deep(.ui-icon) {
  width: 13px;
  height: 13px;
}

.branch-item {
  flex: 1 1 auto;
  min-width: 0;
}

.mark {
  flex: none;
  width: 12px;
  color: var(--accent);
  font-weight: 700;
  text-align: center;
}

.status-line {
  margin: 0;
  padding: 6px 8px;
  color: var(--hidden);
  font-size: var(--text-s);
}

.outcome {
  margin: 4px;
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
</style>
