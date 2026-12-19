<script setup lang="ts">
import { inboxTabs, type InboxPreferences } from '../../../../shared/agent-inbox/view-memory'
import { useMessages } from '../../composables/use-i18n'
import AppIcon from '../ui/AppIcon.vue'
defineProps<{ ready: boolean; current: InboxPreferences['tab']; action: string | undefined }>()
defineEmits<{ tab: [tab: InboxPreferences['tab']]; create: []; settings: [] }>()
const t = useMessages()
</script>
<template>
  <header class="top raster-top">
    <div class="heading control-row">
      <h1 class="page-title" tabindex="-1">{{ t.inbox.title }}</h1>
      <button v-if="action" class="button" type="button" @click="$emit('create')">
        <AppIcon name="plus" />{{ action }}
      </button>
    </div>
    <nav :aria-label="t.inbox.title">
      <button
        v-for="name in inboxTabs"
        :key="name"
        class="inbox-tab"
        :data-inbox-tab="name"
        :disabled="!ready"
        :aria-current="current === name ? 'page' : undefined"
        @click="$emit('tab', name)"
      >
        {{ t.inbox.view.tabs[name] }}
      </button>
      <!-- Die Einstellungen stehen auf der Seite Einstellungen, Gruppe Inbox (app-rahmen/87). -->
      <button class="inbox-tab" data-inbox-tab="settings" :disabled="!ready" @click="$emit('settings')">
        {{ t.inbox.view.tabs.settings }}
      </button>
    </nav>
  </header>
</template>
<style scoped>
.top {
  --overview-padding: var(--page-inline);
  display: block;
  flex: none;
  padding-bottom: 0;
  border-bottom: 1px solid var(--line);
}
.heading {
  justify-content: space-between;
}
nav {
  display: flex;
  gap: 20px;
  overflow-x: auto;
}
.inbox-tab {
  font: inherit;
  background: none;
  border: 0;
  border-bottom: 2px solid transparent;
  color: var(--muted);
  padding: 10px 0;
  cursor: pointer;
  outline-offset: -2px;
}
.inbox-tab[aria-current],
.inbox-tab:hover:enabled {
  color: var(--text);
}
.inbox-tab[aria-current] {
  border-bottom-color: var(--accent);
}
@container inbox (max-width:560px) {
  .top {
    --overview-padding: 14px;
  }
  nav {
    gap: 10px;
    font-size: var(--text-s);
  }
  .page-title {
    font-size: var(--text-l);
  }
}
</style>
