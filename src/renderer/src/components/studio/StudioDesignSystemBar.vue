<script setup lang="ts">
/**
 * Die Leiste über der Musterseite (design-systems/07, D22, D33, wie im
 * Clickdummy, neben CompareBar): Name, „Standard“, „n nicht übernommen“
 * (zeigt „Prototypen“), „Tokens ungültig · Grund“, „Im Worktree geändert ·
 * Name“, rechts „DESIGN.md öffnen“ und „Standard für neue Prototypen“.
 * Am verknüpften Prototyp zeigt sie Ticket 09 (eigener Zweig, eigene Aktionen).
 */
import { computed } from 'vue'
import { childEntry, ROOT_ENTRY } from '../../../../shared/brands'
import { useMessages } from '../../composables/use-i18n'
import { useOpenFile } from '../../composables/use-open-file'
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
