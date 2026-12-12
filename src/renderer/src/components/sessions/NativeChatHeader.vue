<script setup lang="ts">
import { useTemplateRef } from 'vue'
import type { PaneId } from '../../../../shared/pane'
import type { SessionStatus } from '../../../../shared/session'
import type { NativeSnapshot } from '../../../../shared/sessions/native-session'
import type { Draft } from '../../stores/native-chat'
import { useMessages } from '../../composables/use-i18n'
import { useViewStore } from '../../stores/view'
import { usePaneHandle } from '../../composables/use-pane-handle'
import { statusClass } from '../../sessions/status'
import { useTerminalsStore } from '../../stores/terminals'
import AppIcon from '../ui/AppIcon.vue'
import MaximizeButton from '../frame/MaximizeButton.vue'
import PaneCloseButton from '../frame/PaneCloseButton.vue'
import NativeContext from './NativeContext.vue'
import SplitSessionButton from './SplitSessionButton.vue'
const props = defineProps<{
  title: string
  pane?: PaneId | undefined
  status: SessionStatus | undefined
  snapshot: NativeSnapshot | undefined
  draft: Draft
  cwd?: string | undefined
  canBrowse: boolean
  browsing: boolean
}>()
const emit = defineEmits<{ browse: [] }>()
const view = useViewStore()
const terminals = useTerminalsStore()
const handle = usePaneHandle(() => props.pane)
const messages = useMessages()
const browseButton = useTemplateRef<HTMLButtonElement>('browseButton')
defineExpose({ focusHistory: () => browseButton.value?.focus() })
</script>
<template>
  <header v-bind="handle">
    <h1 class="truncate" :title="title">{{ title }}</h1>
    <div class="summary">
      <span class="state" role="status" :class="statusClass(status)">{{
        status ? messages.status.session[status] : messages.nativeChat.loading
      }}</span>
      <span>{{ messages.providerSettings.chat }}</span>
    </div>
    <div class="actions">
      <div v-if="snapshot" class="context-action" :title="messages.nativeOptions.context">
        <NativeContext :snapshot="snapshot" :draft="draft" :cwd="cwd" />
        <AppIcon class="compact" name="layers" />
      </div>
      <button
        v-if="canBrowse"
        ref="browseButton"
        class="button quiet browse"
        type="button"
        :title="messages.nativeChat.discovery.label"
        :aria-label="messages.nativeChat.discovery.label"
        :aria-expanded="browsing"
        @click="emit('browse')"
      >
        <AppIcon class="compact" name="history" />
        <span>{{ messages.nativeChat.discovery.label }}</span>
      </button>
      <SplitSessionButton :pane="pane" />
      <MaximizeButton :pane="pane" />
      <PaneCloseButton :pane="pane" :show-close="view.isSplit" @close="terminals.closePane(pane)" />
    </div>
  </header>
</template>
<style scoped>
header {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  grid-template-rows: 1fr 1fr;
  align-items: center;
  min-width: 0;
  box-sizing: border-box;
  flex: 0 0 var(--header-height);
  height: var(--header-height);
  padding: 6px 8px 6px 12px;
  border-bottom: 1px solid var(--line);
  background: var(--surface);
}
h1 {
  min-width: 0;
  margin: 0;
  padding-inline-end: 6px;
  color: var(--text);
  font-size: var(--text-base);
  font-weight: 650;
}
.summary {
  display: flex;
  align-items: center;
  column-gap: 8px;
  white-space: nowrap;
  color: var(--muted);
  font-size: var(--text-s);
}
.state {
  font-weight: 600;
  color: var(--status-color, var(--muted));
}
.actions {
  grid-area: 1 / 2 / 3 / 3;
  display: flex;
  align-items: center;
}
.actions > :deep(.button),
.context-action :deep(.context) {
  border: 0;
  border-radius: 0;
  min-height: 30px;
}
.context-action {
  display: grid;
  place-items: center;
  color: var(--muted);
}
.compact {
  display: none;
}
@container (max-width: 560px) {
  .compact {
    display: block;
    pointer-events: none;
  }
  .context-action > .compact,
  .context-action :deep(.context) {
    grid-area: 1 / 1;
  }
  /* Der Text der Kontexttaste bleibt ihr zugänglicher Name. */
  .context-action :deep(.context) {
    font-size: 0;
  }
  .context-action:is(:hover, :focus-within) {
    color: var(--text);
  }
  .browse span {
    display: none;
  }
  .actions > :deep(.button),
  .context-action :deep(.context) {
    width: 30px;
    min-width: 30px;
    padding: 0;
  }
}
@container (max-width: 360px) {
  header {
    padding: 2px 6px;
    grid-template-rows: 30px 1fr;
  }
  .actions {
    grid-row: 1;
  }
  .summary {
    grid-column: 1 / -1;
  }
}
</style>
