<script setup lang="ts">
/** Angaben in „Mehr zum Chat“. Werte sind Beispieldaten, fehlende Meldungen bleiben unbekannt (237, 242). */
import { computed } from 'vue'
import type { Chat } from '../data'
import { go, folderOf, inProject, projectName, pullName, pullOf, s, swap } from '../store'
import { phaseWords } from './words'
import RowButton from './RowButton.vue'

const props = defineProps<{ chat: Chat; blocked?: string | undefined }>()
const pull = computed(() => pullOf(props.chat.pull))
const activity = computed(() => props.chat.activity)
const branches = computed(() => s.chats.filter((one) => inProject(one) && one.createdByAgent && one.parent === props.chat.id))
const total = computed(() => {
  const values = activity.value
  return values && values.commands + values.reads + values.changes + values.other
})
</script>

<template>
  <div class="grid gap-3 text-sm">
    <dl class="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
      <dt>Kontingent</dt>
      <dd>{{ chat.id === 'suche' ? '72 % übrig' : 'unbekannt' }}</dd>
      <dt>Kontext</dt>
      <dd>{{ chat.context != null ? chat.context + ' % belegt' : 'unbekannt' }}</dd>
    </dl>
    <UProgress v-if="chat.context != null" :model-value="chat.context" aria-label="Belegter Kontext" />
    <dl class="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
      <dt>Anbieter</dt>
      <dd>{{ chat.provider }} · {{ chat.model }}</dd>
      <dt>Berechtigung</dt>
      <dd>{{ chat.readOnly ? 'Nur lesen' : (chat.access ?? 'Erst fragen') }}</dd>
      <dt>Projekt</dt>
      <dd>{{ projectName(chat.project) }}</dd>
      <dt>Ordner</dt>
      <dd>{{ folderOf(chat) }}</dd>
      <dt>Branch</dt>
      <dd>{{ s.is.noGit ? 'Kein Git' : (pull?.branch ?? (chat.worktree ? 'feature/' + chat.worktree : 'main')) }}</dd>
    </dl>
    <RowButton
      v-if="pull && !s.is.noBacklog && !(s.is.noGit && pull.number)"
      class="rounded-xl bg-elevated"
      :title="pullName(pull) + ' · ' + pull.title"
      icon="i-lucide-git-pull-request"
      @click="go('B2', pull.id)"
    >
      Arbeitsstand · {{ phaseWords[pull.phase].label }}
    </RowButton>
    <div v-else class="rounded-xl bg-elevated p-3">
      <p>{{ s.is.noBacklog ? 'Backlog ausgeschaltet' : 'Kein Arbeitsstand' }}</p>
      <p v-if="blocked && !s.is.noBacklog" class="text-muted">{{ blocked }}</p>
      <UButton
        v-else-if="!s.is.noBacklog && !pull && s.is.canStart && !chat.idea && !chat.readOnly && !chat.terminal"
        variant="ghost"
        @click="swap('C7', chat.id)"
        >PR erstellen</UButton
      >
    </div>
    <slot />
    <section>
      <h3 class="mb-2 text-base font-semibold">Aktivität</h3>
      <dl class="grid grid-cols-[1fr_auto] gap-x-3 gap-y-2">
        <dt>Werkzeugaufrufe</dt>
        <dd>{{ total ?? 'unbekannt' }}</dd>
        <template v-if="activity">
          <dt>Befehle · Lesen · Änderungen · Sonstige</dt>
          <dd>{{ activity.commands }} · {{ activity.reads }} · {{ activity.changes }} · {{ activity.other }}</dd>
          <dt>Gescheitert oder abgelehnt</dt>
          <dd>{{ activity.failed + activity.denied }}</dd>
        </template>
        <dt>Unteragenten</dt>
        <dd>unbekannt</dd>
        <dt>Freigaben</dt>
        <dd>{{ activity?.approvals ?? 'unbekannt' }}</dd>
        <dt>Verdichtungen</dt>
        <dd>{{ activity?.summaries ?? 'unbekannt' }}</dd>
        <dt>Weckungen</dt>
        <dd>{{ activity?.wakes ?? 'unbekannt' }}</dd>
      </dl>
      <RowButton
        v-if="branches.length"
        class="mt-3"
        :title="'Abgezweigte Chats · ' + branches.length"
        icon="i-lucide-git-branch"
        @click="((s.mapFocus = chat.id), (s.mapView = undefined), swap('C2'))"
        >Auf Karte zeigen</RowButton
      >
      <p v-else class="mt-3 font-semibold">Abgezweigte Chats · {{ activity ? 0 : 'unbekannt' }}</p>
      <details v-if="chat.subscriptions?.length" class="mt-1">
        <summary class="cursor-pointer py-3 font-semibold text-primary">Aktive Abos · {{ chat.subscriptions.length }}</summary>
        <p v-for="item in chat.subscriptions" :key="item" class="pb-2">{{ item }}</p>
      </details>
      <p v-else class="mt-3 font-semibold">Aktive Abos · {{ chat.subscriptions ? 0 : 'unbekannt' }}</p>
    </section>
  </div>
</template>
<style scoped>
dd {
  color: var(--ui-text-muted);
  text-align: right;
}
</style>
