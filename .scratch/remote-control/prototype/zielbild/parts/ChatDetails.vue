<script setup lang="ts">
/** Drei Reiter für Angaben zu einer Session (237, 242, 255, 257, 261). Alle Werte sind Beispiele. */
import { computed, ref } from 'vue'
import type { Chat } from '../data'
import { chatPullAction, folderOf, go, inProject, projectName, pullName, pullOf, s, swap } from '../store'
import { describeContext, pullWord } from './words'
import RowButton from './RowButton.vue'

const props = defineProps<{ chat: Chat; report: boolean; blocked?: string | undefined }>()
const pullAction = computed(() => chatPullAction(props.chat))
const pull = computed(() => pullOf(props.chat.pull))
const activity = computed(() => props.chat.activity)
const branches = computed(() =>
  s.chats.filter((one) => inProject(one) && !one.archived && one.createdByAgent && one.parent === props.chat.id)
)
const reports = computed(() => props.chat.messages.flatMap((message) => (message.report ? [message.report] : [])))
const total = computed(() => {
  const values = activity.value
  return values && values.commands + values.reads + values.changes + values.other
})
const input = computed(() => {
  const usage = props.chat.usage
  return usage && usage.fresh + usage.cached + usage.stored
})
const number = new Intl.NumberFormat('de-DE')
const showHistory = computed(
  () => !!(reports.value.length || activity.value || props.chat.usage || branches.value.length || props.chat.subscriptions?.length)
)
const tabs = computed(() => [
  { label: 'Stand', value: 'stand', slot: 'stand' as const },
  ...(showHistory.value ? [{ label: 'Verlauf', value: 'history', slot: 'history' as const }] : []),
  { label: 'Umgebung', value: 'environment', slot: 'environment' as const }
])
const part = ref(props.report && reports.value.length ? 'history' : 'stand')
</script>

<template>
  <UTabs
    v-model="part"
    :items="tabs"
    variant="link"
    class="facts w-full"
    :ui="{ trigger: 'flex-1 px-1', content: 'min-w-0 w-full' }"
  >
    <template #stand>
      <section>
        <div class="flex flex-wrap justify-between gap-x-3">
          <h3>Kontext</h3>
          <span>{{ describeContext(chat).label }}</span>
        </div>
        <UProgress v-if="chat.context != null" class="mt-1.5" :model-value="chat.context" aria-label="Belegter Kontext" />
        <div class="mt-4 flex flex-wrap justify-between gap-x-3">
          <h3>Kontingent</h3>
          <span>{{ chat.id === 'suche' ? '72 % übrig' : 'unbekannt' }}</span>
        </div>
        <UProgress v-if="chat.id === 'suche'" class="mt-1.5" color="neutral" :model-value="72" aria-label="Übriges Kontingent" />
      </section>
      <section>
        <h3>Arbeitsstand</h3>
        <RowButton
          v-if="pull && !s.is.noBacklog && !(s.is.noGit && pull.number)"
          class="mt-1"
          :title="pullName(pull) + ' · ' + pull.title"
          icon="i-lucide-git-pull-request"
          @click="go('B2', pull.id)"
        >
          {{ pullWord(pull).label }}
        </RowButton>
        <p v-else-if="pullAction !== 'check'" class="mt-1 text-muted">
          {{ s.is.noBacklog ? 'Backlog ausgeschaltet' : s.is.noGit ? 'Ordner ohne Git' : 'Kein Arbeitsstand verknüpft' }}
        </p>
        <UButton v-if="pullAction === 'check'" variant="soft" class="mt-2" icon="i-lucide-search" @click="swap('C7', chat.id)"
          >PR-Status prüfen</UButton
        >
        <template v-else-if="pullAction === 'create'">
          <p v-if="blocked" class="mt-1 text-sm text-muted">{{ blocked }}</p>
          <UButton v-else variant="soft" class="mt-2" icon="i-lucide-git-pull-request-create" @click="swap('C7', chat.id)"
            >PR erstellen</UButton
          >
        </template>
        <dl v-if="!chat.terminal" class="mt-3">
          <dt>Ordner</dt>
          <dd>{{ folderOf(chat) }}</dd>
          <dt>Branch</dt>
          <dd>{{ s.is.noGit ? 'Kein Git' : (pull?.branch ?? (chat.worktree ? 'feature/' + chat.worktree : 'main')) }}</dd>
        </dl>
      </section>
    </template>
    <template #history>
      <section v-if="reports.length">
        <h3>Erstellt</h3>
        <details v-for="(page, i) of reports" :key="page.title" :open="report && i === 0">
          <summary class="cursor-pointer py-3 font-semibold text-primary">{{ page.title }}</summary>
          <p class="pb-2">{{ page.text }}</p>
        </details>
      </section>
      <section v-if="activity || branches.length || chat.subscriptions?.length">
        <h3>Aktivität</h3>
        <dl v-if="activity" class="mt-3">
          <dt>Werkzeugaufrufe</dt>
          <dd>{{ total }}</dd>
          <dt>Befehle</dt>
          <dd>{{ activity.commands }}</dd>
          <dt>Gelesen</dt>
          <dd>{{ activity.reads }}</dd>
          <dt>Geändert</dt>
          <dd>{{ activity.changes }}</dd>
          <dt>Sonstige</dt>
          <dd>{{ activity.other }}</dd>
          <dt>Gescheitert oder abgelehnt</dt>
          <dd>{{ activity.failed + activity.denied }}</dd>
          <dt>Unteragenten</dt>
          <dd>unbekannt</dd>
          <dt>Freigaben</dt>
          <dd>{{ activity.approvals }}</dd>
          <dt>Verdichtungen</dt>
          <dd>{{ activity.summaries }}</dd>
          <dt>Weckungen</dt>
          <dd>{{ activity.wakes }}</dd>
        </dl>
        <RowButton
          v-if="branches.length"
          class="mt-2"
          :title="'Abgezweigte Chats · ' + branches.length"
          icon="i-lucide-git-branch"
          @click="((s.mapFocus = chat.id), (s.mapView = undefined), swap('C2'))"
          >Auf Karte zeigen</RowButton
        >
        <p v-else class="mt-3 font-semibold">Abgezweigte Chats · {{ activity ? 0 : 'unbekannt' }}</p>
        <details v-if="chat.subscriptions?.length">
          <summary class="cursor-pointer py-3 font-semibold text-primary">Aktive Abos · {{ chat.subscriptions.length }}</summary>
          <p v-for="item in chat.subscriptions" :key="item" class="pb-2">{{ item }}</p>
        </details>
        <p v-else class="mt-3 font-semibold">Aktive Abos · {{ chat.subscriptions ? 0 : 'unbekannt' }}</p>
      </section>
      <section v-if="chat.usage && input !== undefined">
        <h3>Verbrauch</h3>
        <dl class="mt-3">
          <dt class="font-semibold">Token ein</dt>
          <dd class="font-semibold">{{ number.format(input) }}</dd>
          <dt>Neu</dt>
          <dd>{{ number.format(chat.usage.fresh) }}</dd>
          <dt>Aus dem Zwischenspeicher</dt>
          <dd>{{ number.format(chat.usage.cached) }}</dd>
          <dt>Im Zwischenspeicher abgelegt</dt>
          <dd>{{ number.format(chat.usage.stored) }}</dd>
          <dt class="font-semibold">Token aus</dt>
          <dd class="font-semibold">{{ number.format(chat.usage.output) }}</dd>
        </dl>
      </section>
    </template>
    <template #environment>
      <section>
        <h3>Womit und wo</h3>
        <dl class="mt-3">
          <template v-if="chat.agentName"
            ><dt>Agent</dt>
            <dd>{{ chat.agentName }}</dd></template
          >
          <dt>Anbieter</dt>
          <dd>{{ chat.provider }}</dd>
          <dt>Modell</dt>
          <dd>{{ chat.model }}</dd>
          <template v-if="chat.effort"
            ><dt>Aufwand</dt>
            <dd>{{ chat.effort }}</dd></template
          >
          <dt>Berechtigung</dt>
          <dd>{{ chat.archived || chat.readOnly ? 'Nur lesen' : (chat.access ?? 'Erst fragen') }}</dd>
          <dt>Projekt</dt>
          <dd>{{ projectName(chat.project) }}</dd>
          <dt>Ordner</dt>
          <dd>{{ folderOf(chat) }}</dd>
        </dl>
      </section>
    </template>
  </UTabs>
</template>
<style scoped>
.facts :deep([role='tabpanel']) {
  height: clamp(14rem, 57dvh, 29rem);
  overflow: auto;
  overscroll-behavior: contain;
  font-size: var(--phone-text);
  font-variant-numeric: tabular-nums;
}
section {
  padding: 1rem 2px;
}
section + section {
  border-top: 1px solid var(--ui-border);
}
h3 {
  font-weight: 650;
  color: var(--ui-text-highlighted);
}
dl {
  display: grid;
  grid-template-columns: minmax(0, 1fr) fit-content(70%);
  gap: 0.5rem 1rem;
}
dd {
  color: var(--ui-text-muted);
  text-align: right;
}
@media (width < 18rem) {
  .facts :deep([role='tabpanel']) {
    height: auto;
    overflow: visible;
  }
  dl {
    display: block;
  }
  dd {
    text-align: left;
    margin-bottom: 0.75rem;
  }
}
</style>
