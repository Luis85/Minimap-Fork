<script setup lang="ts">
/**
 * Das Commit-Feld fest am unteren Rand der Git-Leiste (git-integration/05,
 * I10, I17, Anordnung C): die Nachricht, darunter „Commit (n)“ und der Pfeil
 * mit „Commit & Push“ und „Letzten Commit ändern (Amend)“ (Register:
 * `git-commit-commands.ts`). Mod+Enter in der Nachricht committet. Was nicht
 * gelang, steht als Wort darunter. Rechts oben im Feld der Nachricht bleibt
 * Platz für den Vorschlag (Ticket 07).
 */
import { computed, nextTick, ref, useId, watch } from 'vue'
import { acceleratorOf, ariaKeys, keyLabel, matchesKeys } from '../../../../shared/command-keys'
import { execute, menuEntries, type Handlers } from '../../../../shared/commands'
import { gitCommitMenuCommands, type GitCommitMenuCommandId } from '../../../../shared/git-commit-commands'
import type { WorkingState } from '../../../../shared/git/working-changes'
import { api } from '../../app/api'
import { useMessages } from '../../composables/use-i18n'
import { usePopupMenu } from '../../composables/use-popup-menu'
import { canAmend, canCommit, stagedCount } from '../../git-bar/commit-rules'
import { useGitCommitStore } from '../../stores/git-commit'
import AppIcon from '../ui/AppIcon.vue'

const props = defineProps<{ state: WorkingState }>()

const t = useMessages()
const commit = useGitCommitStore()
const menuId = useId()
const commitKeys = gitCommitMenuCommands['git-commit'].keys
const shortcut = ariaKeys(acceleratorOf(commitKeys, api.host.id))

const staged = computed(() => stagedCount(props.state.changes))
const facts = computed(() => ({
  message: commit.message,
  staged: staged.value,
  hasHead: props.state.head !== null,
  busy: commit.busy
}))
const menuState = computed(() => ({ canCommit: canCommit(facts.value), canAmend: canAmend(facts.value) }))
const entries = computed(() => menuEntries(gitCommitMenuCommands, t.value, menuState.value, api.host.id))
const failure = computed(() => {
  const now = commit.failure
  return now && t.value.gitCommit.failure(t.value.gitCommit.steps[now.step], t.value.gitActions.reasons[now.reason])
})

const root = ref<HTMLElement>()
const toggle = ref<HTMLButtonElement>()
const items = ref<HTMLButtonElement[]>([])
const { open, hide, onToggleKey, onMenuKey } = usePopupMenu(root, toggle, {
  items: () => items.value,
  show: () => void show(true)
})

watch(
  () => commit.busy,
  (now) => now && hide(false)
)

async function show(focusFirst: boolean): Promise<void> {
  open.value = true
  await nextTick()
  if (focusFirst) items.value[0]?.focus()
}

const runs: Handlers<GitCommitMenuCommandId, void> = {
  'git-commit': () => void commit.commit(),
  'git-commit-push': () => void commit.commitAndPush(),
  'git-amend': () => void commit.amend()
}

function choose(id: GitCommitMenuCommandId, enabled: boolean): void {
  if (!enabled) return
  hide(true)
  execute(runs, id, undefined)
}

/** Mod+Enter in der Nachricht: Commit, wenn er geht. */
function onMessageKey(event: KeyboardEvent): void {
  if (!matchesKeys(event, commitKeys, api.host.id)) return
  event.preventDefault()
  if (menuState.value.canCommit) void commit.commit()
}
</script>

<template>
  <div class="commit-dock" role="group" :aria-label="t.gitCommit.field">
    <!-- Ticket 07 setzt den Knopf „Nachricht vorschlagen“ oben rechts in dieses Feld. -->
    <div class="message">
      <textarea
        v-model="commit.message"
        class="commit-message"
        rows="3"
        :placeholder="t.gitCommit.message"
        :aria-label="t.gitCommit.messageLabel"
        :aria-keyshortcuts="shortcut"
        @keydown="onMessageKey"
      ></textarea>
    </div>
    <div ref="root" class="commit-actions">
      <button
        type="button"
        class="button primary main"
        data-command="git-commit"
        :disabled="!menuState.canCommit"
        :aria-keyshortcuts="shortcut"
        @click="commit.commit()"
      >
        {{ t.gitCommit.commit(staged) }}
      </button>
      <button
        ref="toggle"
        type="button"
        class="button more"
        :aria-label="t.gitCommit.more"
        :title="t.gitCommit.more"
        aria-haspopup="menu"
        :aria-expanded="open"
        :aria-controls="open ? menuId : undefined"
        @click="open ? hide(false) : show(false)"
        @keydown="onToggleKey"
      >
        <AppIcon name="right" class="chevron" />
      </button>
      <div v-if="open" :id="menuId" class="menu" role="menu" @keydown="onMenuKey">
        <template v-for="entry in entries" :key="entry.id">
          <div v-if="entry.separated" class="separator" role="separator"></div>
          <button
            ref="items"
            type="button"
            role="menuitem"
            class="menu-item"
            :aria-disabled="entry.enabled ? undefined : 'true'"
            :data-command="entry.id"
            @click="choose(entry.id, entry.enabled)"
          >
            <span class="label">{{ entry.label }}</span>
            <kbd v-if="entry.keys" class="keys" aria-hidden="true">{{ keyLabel(entry.keys) }}</kbd>
          </button>
        </template>
      </div>
    </div>
    <p v-if="failure" class="commit-failure" role="status" :title="commit.failure?.gitMessage">{{ failure }}</p>
  </div>
</template>

<style scoped>
/* Fest am unteren Rand der Leiste (Anordnung C): bleibt bei vielen Änderungen sichtbar. */
.commit-dock {
  display: grid;
  flex-shrink: 0;
  gap: 6px;
  padding: 8px 12px 8px 16px;
  background: var(--sidebar);
  border-top: 1px solid var(--line);
}

.message {
  position: relative;
}

.commit-message {
  display: block;
  box-sizing: border-box;
  width: 100%;
  min-height: 56px;
  resize: none;
  font-size: var(--text-m);
  line-height: 1.45;
}

.commit-message:focus {
  border-color: var(--line-accent);
  outline: none;
}

/* Zwei Knöpfe als einer, wie „Neues Ticket ▾“ (BoardNewMenu.vue). */
.commit-actions {
  position: relative;
  display: flex;
}

.commit-actions .main {
  flex: 1;
  border-top-right-radius: 0;
  border-bottom-right-radius: 0;
}

.commit-actions .more {
  width: 34px;
  padding: 0;
  margin-left: -1px;
  border-top-left-radius: 0;
  border-bottom-left-radius: 0;
}

.commit-actions .main:focus-visible,
.commit-actions .more:focus-visible {
  position: relative;
  z-index: 1;
}

.chevron {
  width: 13px;
  height: 13px;
  transform: rotate(-90deg);
}

/* Das Feld steht unten: Das Menü öffnet nach oben. */
.menu {
  position: absolute;
  right: 0;
  bottom: calc(100% + 4px);
  z-index: 5;
  display: flex;
  flex-direction: column;
  min-width: 100%;
  padding: 4px;
  box-sizing: border-box;
  background: var(--surface);
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-m);
}

.menu-item {
  display: flex;
  gap: 12px;
  padding: 0 10px;
  white-space: nowrap;
}

.separator {
  height: 1px;
  margin: 4px 2px;
  background: var(--line);
}

.menu-item[aria-disabled='true'] {
  color: var(--hidden);
  cursor: default;
}

.menu-item .label {
  flex: 1;
}

.menu-item .keys {
  color: var(--hidden);
  font: var(--text-s) var(--sans);
}

.commit-failure {
  margin: 0;
  color: var(--red);
  font-size: var(--text-s);
}
</style>
