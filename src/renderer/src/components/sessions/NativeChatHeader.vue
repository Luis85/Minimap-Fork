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
    <div class="identity">
      <h1 class="truncate" :title="title">{{ title }}</h1>
      <span class="truncate">{{ messages.providerSettings.chat }}</span>
    </div>
    <span class="state" role="status" :class="statusClass(status)">{{
      status ? messages.status.session[status] : messages.nativeChat.loading
    }}</span>
    <NativeContext v-if="snapshot" :snapshot="snapshot" :draft="draft" :cwd="cwd" />
    <button
      v-if="canBrowse"
      ref="browseButton"
      class="button"
      type="button"
      :aria-expanded="browsing"
      @click="emit('browse')"
    >
      {{ messages.nativeChat.discovery.label }}
    </button>
    <SplitSessionButton :pane="pane" />
    <MaximizeButton :pane="pane" />
    <PaneCloseButton :pane="pane" :show-close="view.isSplit" @close="terminals.closePane(pane)" />
  </header>
</template>
<style scoped>
header {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;

  box-sizing: border-box;
  flex: 0 0 var(--header-height);
  height: var(--header-height);
  padding: 6px 12px;
  min-height: var(--header-height);
  border-bottom: 1px solid var(--line);
  background: var(--surface);
}
.identity {
  min-width: 0;
  margin-inline-end: auto;
  display: grid;
  gap: 2px;
  color: var(--muted);
  font-size: var(--text-s);
}
h1 {
  color: var(--text);
  font-size: var(--text-base);
  font-weight: 650;
  margin: 0 auto 0 0;
}
.state {
  font-size: var(--text-m);
  white-space: nowrap;
  color: var(--status-color, var(--muted));
}
@container (max-width:340px) {
  header {
    padding-inline: 6px;
    gap: 4px;
  }
}
</style>
