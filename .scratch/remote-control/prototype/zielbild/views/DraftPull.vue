<script setup lang="ts">
/** Die Prüfansicht vor einem Draft-PR (C7): Ziel, Leserkreis, Basis und Inhalt. Erst die Bestätigung legt etwas an. */
import NativeField from '../parts/NativeField.vue'
import { firstChat, revision } from '../first-project'
import { activity, providerFor } from '../data'
import { computed, nextTick, ref, watch, useTemplateRef } from 'vue'
import type { Pull } from '../data'
import ScreenDock from '../../../../../src/renderer/src/phone/components/frame/ScreenDock.vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import {
  back,
  changeCount,
  chatOf,
  go,
  here,
  ideaFor,
  newId,
  projectRepo,
  pullName,
  pullOf,
  s,
  say,
  swap,
  toSlug,
  visiblePull
} from '../store'

const origin = here.value
const source = computed(() => chatOf(origin.id))
const parent = computed(() => pullOf(origin.id))
const linked = computed(() => pullOf(source.value?.pull))
const fromStudio = computed(() => !!s.first && !s.first.request && revision.value?.chat === origin.id)
const summary = fromStudio.value && revision.value ? [s.first?.idea, 'Prüfziel · ' + revision.value.goal].join('\n\n') : undefined
const repo = computed(() => projectRepo(source.value?.project ?? parent.value?.project))
const existing = computed(() => (linked.value?.phase !== 'done' ? linked.value : undefined))
const returnLabel = parent.value ? 'Zu ' + pullName(parent.value) : s.way.at(-2)?.view === 'C5' ? 'Zum Entwurf' : 'Zum Chat'
const place = `pull:${here.value.id}`
s.drafts[`${place}:title`] ??= parent.value ? '' : fromStudio.value ? (chatOf(firstChat)?.title ?? '') : (source.value?.title ?? '')
s.drafts[`${place}:body`] ??= parent.value ? '' : (summary ?? source.value?.gist ?? '')
const title = computed({ get: () => s.drafts[`${place}:title`] ?? '', set: (value) => (s.drafts[`${place}:title`] = value) })
const body = computed({ get: () => s.drafts[`${place}:body`] ?? '', set: (value) => (s.drafts[`${place}:body`] = value) })
const base = computed(() => (parent.value ? `${pullName(parent.value)} · ${parent.value.branch}` : 'main'))
const branch = computed(() => 'feature/' + (toSlug(title.value).slice(0, 28) || 'neu'))
const sending = ref(false)
const failed = computed(() => !sending.value && !!s.checkingPull[place])
const changed = ref(false)
const refreshed = ref(false)
function refresh() {
  s.is.changedBase = false
  changed.value = false
  refreshed.value = true
}
const blocked = computed(() =>
  fromStudio.value && revision.value?.result !== 'accepted'
    ? 'Prüfe zuerst den Entwurf im Studio.'
    : !s.is.canStart
      ? 'Erlaube am Rechner „Sessions starten“.'
      : s.is.noGitHubAccount
        ? 'Melde dich am Rechner bei GitHub an.'
        : s.is.noGit
          ? 'Dieser Ordner hat kein Git. Unter „Planung“ geht es ohne.'
          : s.is.offline
            ? 'Getrennt. Der Entwurf bleibt stehen.'
            : undefined
)

const notices = useTemplateRef<HTMLElement>('notices')
watch([failed, changed, refreshed, blocked], async () => {
  if (!(changed.value || failed.value || refreshed.value || blocked.value)) return
  await nextTick()
  notices.value?.focus({ preventScroll: true })
  notices.value?.scrollIntoView({ block: 'start' })
})

function create() {
  if (existing.value || blocked.value || sending.value || !title.value.trim()) return
  if (changed.value) return refresh()
  if (s.is.changedBase && !failed.value) {
    refreshed.value = false
    changed.value = true
    return
  }
  // Auch wer während der Anfrage zurückgeht, landet anschließend bei der Prüfung.
  const retry = failed.value
  sending.value = true
  s.checkingPull[place] = true
  setTimeout(() => {
    sending.value = false
    if (origin !== here.value || blocked.value || (s.is.unclearSend && !retry)) return
    delete s.checkingPull[place]
    const tickets: string[] = []
    if (fromStudio.value && revision.value) {
      const id = newId('ticket')
      const goal = revision.value.goal
      s.tickets.push({ id, title: 'Prüfziel umsetzen', state: 'open', criteria: [{ text: goal, met: false }] })
      tickets.push(id)
    } else if (source.value?.idea) {
      for (const label of ideaFor(source.value).tickets) {
        const id = newId('ticket')
        s.tickets.push({ id, title: label, state: 'open', criteria: [] })
        tickets.push(id)
      }
    }
    const pull: Pull = {
      id: newId('pr'),
      activity: activity('Entwurf angelegt'),
      number: Math.max(0, ...s.pulls.filter((p) => p.project === s.project).map((one) => one.number ?? 0)) + 1,
      project: source.value?.project ?? parent.value!.project,
      title: title.value,
      gist: body.value.split('\n')[0] || title.value,
      phase: 'open',
      branch: branch.value,
      base: base.value,
      parent: here.value.id!,
      tickets,
      checks: 'none',
      body: body.value
    }
    if (fromStudio.value && s.first) s.first.request = pull.id
    s.pulls.push(pull)
    s.createdPull = pull.id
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
        provider: providerFor(s.defaults.model),
        age: 'gerade eben',
        parent: pull.id,
        pull: pull.id,
        model: s.defaults.model,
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
  <ScreenTop
    :title="existing ? 'Offener Pull Request' : failed ? 'PR-Status prüfen' : parent ? 'PR abzweigen' : 'Draft-PR anlegen'"
    >{{ parent ? `aus ${pullName(parent)} ${parent.title}` : source?.title }}</ScreenTop
  >
  <ScreenBody v-if="existing">
    <div class="grid gap-3 p-4">
      <p v-if="!visiblePull(existing)">Der zugeordnete Pull Request ist in diesem Ordner nicht verfügbar.</p>
      <p v-else>Zu diesem Chat gibt es bereits einen offenen Pull Request.</p>
      <UButton v-if="visiblePull(existing)" block icon="i-lucide-git-pull-request" @click="swap('B2', existing.id)"
        >{{ pullName(existing) }} · {{ existing.title }}</UButton
      >
    </div>
  </ScreenBody>
  <ScreenBody v-else>
    <div class="grid gap-4 p-4">
      <section
        ref="notices"
        v-show="changed || (refreshed && !failed) || failed || blocked"
        class="grid gap-2"
        tabindex="-1"
        aria-live="polite"
      >
        <UAlert
          v-if="changed"
          color="warning"
          variant="subtle"
          icon="i-lucide-git-branch"
          title="Die Basis hat sich geändert"
          description="Aktualisiere die Vorschau und prüfe den neuen Stand, bevor du den Entwurf anlegst."
        />
        <UAlert
          v-else-if="refreshed && !failed"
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
      </section>
      <NativeField label="Titel" required v-model="title" :disabled="sending || failed" placeholder="Was ist danach anders?" />
      <NativeField
        label="Beschreibung"
        help="Veröffentlicht werden Titel und Beschreibung. Das Gespräch bleibt im Chat."
        v-model="body"
        :disabled="sending || failed"
        :rows="4"
      />
      <dl class="grid publication-facts">
        <dt>Ziel</dt>
        <dd class="min-w-0 wrap-anywhere">{{ repo }}</dd>
        <dt>Lesbar für</dt>
        <dd class="font-semibold text-warning">alle, das Repository ist öffentlich</dd>
        <dt>Baut auf</dt>
        <dd>{{ base }}</dd>
        <dt>Neuer Branch</dt>
        <dd class="break-all">{{ branch }}</dd>
        <dt>Dateien</dt>
        <dd v-if="!parent && source?.changedFiles?.length" class="min-w-0 wrap-anywhere">
          <strong>{{ changeCount(source.changedFiles.length) }}</strong><br />{{ source.changedFiles.slice(0, 6).join(', ')
          }}{{ source.changedFiles.length > 6 ? ' …' : '' }}
        </dd>
        <dd v-else>{{ parent ? 'nur der Entwurf' : 'keine weiteren Angaben' }}</dd>
      </dl>
    </div>
  </ScreenBody>
  <ScreenDock v-if="!existing" class="form-actions grid grid-cols-2">
    <p v-if="!s.is.noGit" class="col-span-full grid gap-0.5 text-sm">
      <strong class="min-w-0 wrap-anywhere text-warning">Öffentlich · {{ repo }}</strong>
      <span class="text-muted">Basis · {{ base }}</span>
    </p>
    <UButton color="neutral" variant="outline" @click="back">{{ sending || failed ? returnLabel : 'Abbrechen' }}</UButton>
    <UButton :loading="sending" :disabled="!title.trim() || !!blocked" @click="create">{{
      failed ? 'Prüfen und weiter' : changed ? 'Vorschau erneuern' : 'Draft-PR anlegen'
    }}</UButton>
    <UButton v-if="s.is.noGit && !failed" class="col-span-2" variant="soft" @click="go('B7')">Lokal planen</UButton>
  </ScreenDock>
</template>
