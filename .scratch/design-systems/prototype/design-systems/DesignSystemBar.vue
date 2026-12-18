<script setup lang="ts">
/**
 * Leiste über der Seite (wie CompareBar): am Designsystem Name, „Standard“, Datei und Zustände (D13, D20, D22);
 * am Prototyp das verknüpfte Designsystem mit „Wählen …“ (D11), „Designsystem geändert“ mit „Übernehmen“ und
 * „Ignorieren“ (D17) oder „Tokens warten“ (D23).
 */
import { computed } from 'vue'
import AppIcon from '@src/renderer/src/components/ui/AppIcon.vue'
import { useModel } from './model'

const { model, t } = useModel()
const s = model.state
const system = computed(() => model.system(s.active))
const prototype = computed(() => model.prototype(s.active))
const linked = computed(() => model.system(prototype.value?.designSystem))
const stateWord = computed(() => {
  const state = prototype.value?.state
  if (!state || state === 'current' || state === 'changed') return ''
  return { waiting: t.rowState.waiting, sent: t.rowState.sent, 'no-session': t.rowState.noSession, 'tokens-waiting': t.rowState.tokensWaiting }[state]
})
</script>

<template>
  <div class="ds-bar">
    <template v-if="system">
      <AppIcon name="layers" />
      <strong class="name" :title="system.name">{{ system.name }}</strong>
      <span v-if="s.defaultId === system.id" class="word accent">{{ t.isDefault }}</span>
      <span class="path" :title="system.linkedFile ?? system.folder + '/DESIGN.md'">
        {{ system.linkedFile ?? system.folder + '/DESIGN.md' }}
      </span>
      <span v-if="!system.valid" class="word problem">{{ t.invalid }}</span>
      <span v-if="system.inWorktree" class="word">{{ t.inWorktree }}</span>
      <span class="spacer"></span>
      <button v-if="s.defaultId !== system.id" type="button" class="button quiet" @click="model.makeDefault(system.id)">
        {{ t.menu.makeDefault }}
      </button>
    </template>
    <template v-else-if="prototype">
      <span class="label">{{ t.bar.label }}</span>
      <button type="button" class="button quiet choose" @click="s.dialog = { kind: 'choose', prototype: prototype.id }">
        <AppIcon name="layers" />
        <span class="choose-name">{{ linked?.name ?? t.bar.none }}</span>
        <AppIcon name="down" />
      </button>
      <template v-if="prototype.state === 'changed'">
        <span class="word accent">{{ t.bar.changed }}</span>
        <span class="spacer"></span>
        <button type="button" class="button quiet" @click="model.ignore(prototype.id)">{{ t.bar.ignore }}</button>
        <button type="button" class="button primary" @click="model.apply(prototype.id)">{{ t.bar.apply }}</button>
      </template>
      <span v-else-if="stateWord" class="word">{{ stateWord }}</span>
    </template>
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
  max-width: 260px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.path {
  min-width: 0;
  overflow: hidden;
  color: var(--muted);
  font-family: var(--mono);
  font-size: var(--text-s);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.label {
  color: var(--muted);
}

.choose {
  max-width: 280px;
}

.choose-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.word {
  color: var(--muted);
  font-size: var(--text-s);
  white-space: nowrap;
}

.word.accent {
  color: var(--accent);
}

.word.problem {
  color: var(--red);
}

.spacer {
  flex: 1;
}
</style>
