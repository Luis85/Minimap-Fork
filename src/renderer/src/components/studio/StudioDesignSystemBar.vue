<script setup lang="ts">
/**
 * Die Leiste über der Musterseite (design-systems/07, D22, D33, wie im
 * Clickdummy, neben CompareBar): Name, „Standard“, „n nicht übernommen“
 * (zeigt „Prototypen“), „Tokens ungültig · Grund“, „Im Worktree geändert ·
 * Name“, rechts „DESIGN.md öffnen“ und „Standard für neue Prototypen“.
 * Am Prototyp (design-systems/09, D11, D17, D27, D30): das verknüpfte
 * Designsystem mit „Wählen …“ und je Zustand Wort und Aktionen. „Übernehmen“
 * öffnet die Vorschau, „Ignorieren“ lässt sich bis zum Verlassen des Tabs
 * rückgängig machen, ohne Session „Neue Session …“.
 */
import { computed } from 'vue'
import { childEntry, ROOT_ENTRY } from '../../../../shared/brands'
import { useMessages } from '../../composables/use-i18n'
import { useOpenFile } from '../../composables/use-open-file'
import { useStudioDesignSystemApplyStore } from '../../stores/studio-design-system-apply'
import { useStudioDesignSystemTabStore } from '../../stores/studio-design-system-tab'
import { useStudioDesignSystemsStore } from '../../stores/studio-design-systems'
import { designFileOf } from '../../studio/design-system-tab'
import AppIcon from '../ui/AppIcon.vue'

const store = useStudioDesignSystemTabStore()
const designSystems = useStudioDesignSystemsStore()
const openFile = useOpenFile()
const t = useMessages()
const words = computed(() => t.value.studio.designSystems)
const system = computed(() => store.system)
const file = computed(() => (system.value ? designFileOf(system.value) : ''))
const reason = computed(() => (system.value?.invalid ? words.value.reasons[system.value.invalid] : undefined))
const apply = useStudioDesignSystemApplyStore()
const applyWords = computed(() => words.value.apply)
const handoffWords = computed(() => t.value.studio.handoff)
const prototype = computed(() => store.prototype)
const linkedName = computed(() => {
  const linked = prototype.value?.system
  return linked ? (linked.name ?? linked.id) : undefined
})
const problem = computed(() => (apply.problem ? applyWords.value.reasons[apply.problem] : undefined))

function hold(): void {
  const bar = apply.bar
  if (bar?.kind === 'waiting') void apply.hold(bar.handoff)
}

function openApply(): void {
  const open = prototype.value
  if (open?.system) apply.openPreview(open.system.id, [open.record.id])
}

function openDesign(): void {
  const entry = childEntry(ROOT_ENTRY, ...file.value.split('/'))
  if (entry) void openFile(entry)
}
</script>

<template>
  <div v-if="system" class="ds-bar" data-design-system-bar>
    <AppIcon name="layers" />
    <strong class="name" :title="system.name ?? system.id">{{ system.name ?? system.id }}</strong>
    <span v-if="store.isDefault" class="word" data-default>{{ words.isDefault }}</span>
    <button v-if="store.pending" type="button" class="button quiet strong" data-pending @click="store.showPrototypes()">
      {{ words.bar.pending(store.pending) }}
    </button>
    <span v-if="reason" class="word problem" :title="reason" data-invalid>{{ words.invalid }} · {{ reason }}</span>
    <span v-if="system.worktree" class="word" :title="system.worktree" data-worktree>
      {{ words.inWorktree }} · {{ system.worktree }}
    </span>
    <span class="actions">
      <button type="button" class="button quiet" :title="file" data-open-design @click="openDesign">
        {{ words.bar.openFile }}
      </button>
      <button
        v-if="!store.isDefault"
        type="button"
        class="button quiet"
        data-make-default
        @click="designSystems.makeDefault(system.id)"
      >
        {{ words.menu.makeDefault }}
      </button>
    </span>
  </div>
  <div v-else-if="prototype && apply.bar" class="ds-bar" data-prototype-design-system-bar>
    <span class="label">{{ applyWords.label }}</span>
    <strong class="name" :title="linkedName ?? applyWords.none" data-linked-name>{{
      linkedName ?? applyWords.none
    }}</strong>
    <button type="button" class="button quiet" data-choose @click="apply.choosing = prototype.record.id">
      {{ applyWords.choose }}
    </button>
    <template v-if="apply.bar.kind === 'ignored'">
      <span class="word" data-ignored>{{ applyWords.ignored }}</span>
      <span class="actions">
        <button type="button" class="button quiet" :disabled="apply.pending" data-undo @click="apply.undo()">
          {{ applyWords.undo }}
        </button>
      </span>
    </template>
    <template v-else-if="apply.bar.kind === 'waiting'">
      <span class="word strong" data-delivery="waiting">{{ handoffWords.state.waiting }}</span>
      <span class="actions">
        <button type="button" class="button quiet" data-hold @click="hold">
          {{ handoffWords.hold }}
        </button>
      </span>
    </template>
    <span v-else-if="apply.bar.kind === 'sent'" class="word" data-delivery="sent">{{ handoffWords.state.sent }}</span>
    <template v-else-if="apply.bar.kind === 'changed' && !apply.preview">
      <span class="word strong" data-changed>{{ applyWords.changed }}</span>
      <span v-if="apply.bar.held" class="word" data-delivery="held">{{ handoffWords.state.held }}</span>
      <span v-if="!apply.bar.hasSession" class="word">{{ words.noSession }}</span>
      <span class="actions">
        <button
          type="button"
          class="button quiet"
          :disabled="apply.pending"
          data-ignore
          @click="apply.ignore(prototype.record.id)"
        >
          {{ applyWords.ignore }}
        </button>
        <button v-if="apply.bar.hasSession" type="button" class="button primary" data-apply @click="openApply">
          {{ applyWords.apply }}
        </button>
        <button v-else type="button" class="button" data-new-session @click="apply.newSession(prototype.record.id)">
          {{ t.studio.menu.newSession }}
        </button>
      </span>
    </template>
    <span v-else-if="apply.bar.kind === 'tokens-waiting'" class="word" data-tokens-waiting>{{
      words.tokensWaiting
    }}</span>
    <span v-if="problem" class="word problem" role="alert" data-problem>{{ problem }}</span>
  </div>
</template>

<style scoped>
.ds-bar {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  gap: 4px 10px;
  align-items: center;
  min-height: 40px;
  padding: 4px 12px;
  border-bottom: 1px solid var(--line);
}

.name {
  max-width: 240px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.label {
  color: var(--muted);
}

.word {
  overflow: hidden;
  color: var(--muted);
  font-size: var(--text-s);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.strong {
  color: var(--text);
  font-weight: 600;
}

.word.problem {
  color: var(--red);
  font-weight: 600;
}

/* Das Aktionspaar bricht nur als Ganzes um und steht rechts (F3). */
.actions {
  display: flex;
  flex-wrap: nowrap;
  gap: 8px;
  margin-left: auto;
}
</style>
