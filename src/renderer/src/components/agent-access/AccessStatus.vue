<script setup lang="ts">
/**
 * Das Wort in der Statusleiste (`EnvironmentStatusBar.vue`, agenten-zugriff/17, Spec „Sichtbar und widerrufbar“): wer
 * gerade liest, sieht oder steuert, mit „+n“ für weitere. Ohne Farbe: Amber und Blau meinen die Status der Sessions
 * (DESIGN.md); auch „fragt an“ steht ohne Farbe (Abnahme). Ein Klick öffnet die Liste mit „Beenden“ wie das Feld der
 * Kontingente (`ProviderQuota.vue`, `popover`). Offene Anfragen stehen als eigenes Wort davor; ein Klick darauf gibt
 * der Karte den Fokus. Ohne Zugriff und ohne Anfrage steht nichts da.
 */
import { computed, useId } from 'vue'
import type { WindowGrant } from '../../../../shared/agent-api/access-overview'
import { askingWord, statusWord } from '../../agent-access/access-view'
import { useFollowers } from '../../composables/use-followers'
import { useMessages } from '../../composables/use-i18n'
import { useNow } from '../../composables/use-now'
import { useSidebarActions } from '../../composables/use-sidebar-actions'
import { useAgentAccessStore } from '../../stores/agent-access'
import { useEnvironmentStore } from '../../stores/environment'
import AccessList from './AccessList.vue'

const store = useAgentAccessStore()
const environments = useEnvironmentStore()
const actions = useSidebarActions()
useFollowers([{ follow: () => store.follow() }])
const t = useMessages()
const now = useNow()
const id = useId()

const word = computed(() => statusWord(store.access))
const asking = computed(() => askingWord(store.access.requests))
const label = computed(() =>
  [t.value.agentAccess.list.title, word.value?.text, word.value?.more].filter(Boolean).join(' · ')
)
const folder = computed(() => environments.environment?.name ?? '')

function showRequest(): void {
  document.querySelector<HTMLElement>('[data-access-request]')?.focus()
}

function end(grant: WindowGrant): void {
  void store.revoke(grant.holder)
}

function settings(): void {
  document.getElementById(id)?.hidePopover?.()
  void actions.settings('mcp-server')
}
</script>

<template>
  <div v-if="word || asking" class="access-status" data-access-status>
    <button v-if="asking" type="button" class="asking" :title="asking" @click="showRequest">
      <span class="text">{{ asking }}</span>
    </button>
    <template v-if="word">
      <button type="button" class="word" :popovertarget="id" :aria-label="label">
        <span class="text">{{ word.text }}</span><span v-if="word.more" class="more">{{ word.more }}</span>
      </button>
      <section :id="id" popover="auto" :aria-label="t.agentAccess.list.title" class="access-popover">
        <header>
          <span>{{ t.agentAccess.list.title }}</span>
          <button type="button" class="button quiet small" @click="store.revokeAll()">
            {{ t.agentAccess.list.endAll }}
          </button>
        </header>
        <AccessList :grants="store.access.grants" :folder="folder" :now="now" @end="end" />
        <footer>
          <button type="button" class="button quiet small" @click="settings">{{ t.agentAccess.list.settings }}</button>
        </footer>
      </section>
    </template>
  </div>
</template>

<style scoped>
.access-status {
  display: flex;
  flex: 0 1 auto;
  align-items: center;
  gap: 2px;
  min-width: 0;
  padding-left: 6px;
  border-inline-start: 1px solid var(--line);
}

.access-status > button {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  max-width: 280px;
  height: 24px;
  padding: 0 6px;
  color: inherit;
  font: inherit;
  background: none;
  border: 0;
  border-radius: var(--radius-s);
  cursor: pointer;
}

.access-status > button:hover {
  color: var(--text);
  background: var(--hover);
}

.access-status > .asking {
  color: var(--text);
}

.access-status .text {
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.access-status .more {
  flex: none;
}

/* Wie das Feld der Kontingente, ohne Schatten (DESIGN.md): Ton und Linie trennen. */
.access-popover {
  position: fixed;
  inset: auto 12px 34px auto;
  width: min(360px, calc(100vw - 24px));
  max-height: calc(100vh - 54px);
  box-sizing: border-box;
  margin: 0;
  padding: 10px 14px;
  overflow: auto;
  color: var(--text);
  font-size: var(--text-m);
  background: var(--surface);
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-m);
}

.access-popover header,
.access-popover footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.access-popover header {
  padding-bottom: 6px;
  color: var(--muted);
  font-size: var(--text-s);
  font-weight: 600;
  border-bottom: 1px solid var(--line);
}

.access-popover footer {
  justify-content: flex-end;
  padding-top: 6px;
  border-top: 1px solid var(--line);
}
</style>
