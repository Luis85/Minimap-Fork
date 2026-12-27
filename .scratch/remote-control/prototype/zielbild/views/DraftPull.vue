<script setup lang="ts">
/** Die Prüfansicht vor einem Draft-PR (C7): Ziel, Leserkreis, Basis und Inhalt. Erst die Bestätigung legt etwas an. */
import NativeField from '../parts/NativeField.vue'
import { activity } from '../data'
import { computed, ref } from 'vue'
import type { Pull } from '../data'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import { back, chatOf, go, here, newId, pullName, pullOf, s, say, swap } from '../store'

const origin = here.value
const source = computed(() => chatOf(origin.id))
const parent = computed(() => pullOf(origin.id))
const place = `pull:${here.value.id}`
s.drafts[`${place}:title`] ??= parent.value ? '' : (source.value?.title ?? '')
s.drafts[`${place}:body`] ??= parent.value ? '' : (source.value?.gist ?? '')
const title = computed({ get: () => s.drafts[`${place}:title`] ?? '', set: (value) => (s.drafts[`${place}:title`] = value) })
const body = computed({ get: () => s.drafts[`${place}:body`] ?? '', set: (value) => (s.drafts[`${place}:body`] = value) })
const base = computed(() => (parent.value ? `${pullName(parent.value)} · ${parent.value.branch}` : 'main'))
const branch = computed(
  () =>
    `feature/${
      title.value
        .toLowerCase()
        .replace(/[^a-zäöüß0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 28) || 'neu'
    }`
)
const failed = computed(() => !!s.checkingPull[place])
const changed = ref(false)
const refreshed = ref(false)
function refresh() {
  s.is.changedBase = false
  changed.value = false
  refreshed.value = true
}
const sending = ref(false)
const blocked = computed(() =>
  !s.is.canStart
    ? 'Erlaube am Rechner „Sessions starten“.'
    : s.is.noGitHubAccount
      ? 'Melde dich am Rechner bei GitHub an.'
      : s.is.noGit
        ? 'Dieser Ordner hat kein Git. Unter „Planung“ geht es ohne.'
        : s.is.offline
          ? 'Getrennt. Der Entwurf bleibt stehen.'
          : undefined
)

function create() {
  if (blocked.value || sending.value || !title.value.trim()) return
  if (changed.value) return refresh()
  if (s.is.changedBase && !failed.value) {
    refreshed.value = false
    changed.value = true
    return
  }
  sending.value = true
  setTimeout(() => {
    sending.value = false
    if (origin !== here.value || blocked.value) return
    if (s.is.unclearSend && !failed.value) {
      s.checkingPull[place] = true
      return
    }
    delete s.checkingPull[place]
    const tickets: string[] = []
    if (source.value?.idea) {
      for (const label of ['Postleitzahl und Straße vergleichen', 'Meldung an der Kasse zeigen']) {
        const id = newId('ticket')
        s.tickets.push({ id, title: label, state: 'open', criteria: [] })
        tickets.push(id)
      }
    }
    const pull: Pull = {
      id: newId('pr'),
      activity: activity('Entwurf angelegt'),
      number: Math.max(...s.pulls.map((one) => one.number ?? 0)) + 1,
      project: source.value?.project ?? parent.value!.project,
      title: title.value,
      gist: body.value.split('\n')[0] || title.value,
      phase: 'open',
      branch: branch.value,
      base: base.value,
      parent: here.value.id!,
      tickets,
      checks: 'running',
      body: body.value
    }
    s.pulls.push(pull)
    delete s.drafts[`${place}:title`]
    delete s.drafts[`${place}:body`]
    s.mapFocus = pull.id
    if (source.value) source.value.pull = pull.id
    else {
      s.chats.unshift({
        id: newId('chat'),
        project: pull.project,
        title: pull.title,
        gist: pull.gist,
        status: 'ready',
        provider: 'Claude',
        age: 'gerade eben',
        parent: pull.id,
        pull: pull.id,
        model: 'Opus',
        context: 3,
        messages: [{ from: 'agent', text: `Der Arbeitsstand beginnt bei ${base.value}. Womit fange ich an?` }]
      })
    }
    say(`${pullName(pull)} angelegt`)
    swap('B2', pull.id)
  }, 900)
}
</script>

<template>
  <ScreenTop :title="parent ? 'PR abzweigen' : 'Draft-PR anlegen'">{{
    parent ? `aus ${pullName(parent)} ${parent.title}` : source?.title
  }}</ScreenTop>
  <ScreenBody>
    <div class="grid gap-4 p-4">
      <UAlert
        v-if="changed"
        color="warning"
        variant="subtle"
        icon="i-lucide-git-branch"
        title="Die Basis hat sich geändert"
        description="Aktualisiere die Vorschau und prüfe den neuen Stand, bevor du den Entwurf anlegst."
      />
      <UAlert
        v-else-if="refreshed"
        color="info"
        variant="subtle"
        icon="i-lucide-refresh-cw"
        title="Vorschau aktualisiert"
        :description="base + ' enthält einen weiteren Commit. Prüfe, ob die Basis noch passt.'"
      />
      <UAlert
        v-if="failed"
        color="warning"
        variant="subtle"
        icon="i-lucide-circle-help"
        title="Unklar, ob es ankam"
        description="GitHub hat nicht geantwortet. Minimap sucht zuerst nach dem Pull Request, bevor es noch einmal anlegt."
      />
      <UAlert v-if="blocked" color="warning" variant="subtle" icon="i-lucide-lock" :title="blocked" />
      <NativeField label="Titel" required v-model="title" :disabled="sending || failed" placeholder="Was ist danach anders?" />
      <NativeField
        label="Beschreibung"
        help="Veröffentlicht werden Titel und Beschreibung. Das Gespräch bleibt im Chat."
        v-model="body"
        :disabled="sending || failed"
        :rows="4"
      />
      <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-lg border border-default bg-elevated p-3">
        <dt class="text-muted">Ziel</dt>
        <dd>beispiel/{{ source?.project ?? parent?.project }}</dd>
        <dt class="text-muted">Lesbar für</dt>
        <dd class="font-semibold text-warning">alle, das Repository ist öffentlich</dd>
        <dt class="text-muted">Baut auf</dt>
        <dd>{{ base }}</dd>
        <dt class="text-muted">Neuer Branch</dt>
        <dd class="break-all">{{ branch }}</dd>
        <dt class="text-muted">Dateien</dt>
        <dd>{{ parent ? 'nur der Entwurf' : '2 geändert, 1 neu' }}</dd>
      </dl>
    </div>
  </ScreenBody>
  <div class="grid grid-cols-2 gap-2 border-t border-default p-3">
    <UButton color="neutral" variant="outline" @click="back">Abbrechen</UButton>
    <UButton :loading="sending" :disabled="!title.trim() || !!blocked" @click="create">{{
      failed ? 'Prüfen und weiter' : changed ? 'Vorschau erneuern' : 'Draft-PR anlegen'
    }}</UButton>
    <UButton v-if="s.is.noGit && !failed" class="col-span-2" variant="soft" @click="go('B7')">Lokal planen</UButton>
  </div>
</template>
