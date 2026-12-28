<script setup lang="ts">
/** Ein Chat (C3) mit seinen Sonderformen „Nur lesen“ und Terminal, dazu „Mehr“ (C8) als Blatt darüber. */
import { look } from '../review'
import { stopStudio } from '../studio'
import { logo } from '../brand'
import { computed, nextTick, ref, watch } from 'vue'
import { titleFrom, type Chat } from '../data'
import ApprovalCard from '../parts/ApprovalCard.vue'
import ChatActions from '../parts/ChatActions.vue'
import ChatDetails from '../parts/ChatDetails.vue'
import ChatTools from '../parts/ChatTools.vue'
import BottomSheet from '../parts/BottomSheet.vue'
import { agentBlock, assistant, beginIdea, exampleIdea, firstChat, recordGoal, revision, startBlock } from '../first-project'
import StudioSample from '../parts/StudioSample.vue'
import ContextReceipt from '../parts/ContextReceipt.vue'
import MessageBox from '../parts/MessageBox.vue'
import ScreenDock from '../../../../../src/renderer/src/phone/components/frame/ScreenDock.vue'
import ScreenBody from '../parts/ScreenBody.vue'
import RowButton from '../parts/RowButton.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import StateWord from '../parts/StateWord.vue'
import { chatWord, statusWords } from '../parts/words'
import {
  areaBlock,
  back,
  copyText,
  folderOf,
  chatOf,
  chatPullAction,
  changeCount,
  go,
  here,
  inProject,
  newId,
  openTab,
  postChat,
  pullOf,
  pullName,
  visiblePull,
  reply,
  sendNext,
  startAccess,
  s,
  say
} from '../store'

const chat = computed(() => chatOf(here.value.id))
const opening = computed(() => !!chat.value && s.first?.blank === chat.value)
const seedBlock = computed(() => (opening.value ? startBlock.value || agentBlock.value : undefined))
const studio = computed(() => !!chat.value && revision.value?.chat === chat.value.id)
const assigned = computed(() => {
  const pull = pullOf(chat.value?.pull)
  if (pull?.studio && inProject(pull) && visiblePull(pull) && !chat.value?.archived) return pull
})
const job = computed(() => assigned.value?.studio?.jobs.findLast((task) => task.chat === chat.value?.id))
const pullAction = computed(() => chat.value && chatPullAction(chat.value))
const files = computed(() => chat.value?.changedFiles?.length ?? 0)
const blocked = computed(() => {
  if (!chat.value) return
  if (studio.value && revision.value?.result !== 'accepted') return 'Prüfe zuerst den Entwurf im Studio.'
  const reason = areaBlock('B1')
  if (reason) return reason
  if (s.is.noGit) return 'Dieser Ordner hat kein Git. Plane den PR lokal im Backlog.'
  if (folderOf(chat.value) === 'Hauptordner') return 'Im Hauptordner geht das nicht. Beginne einen Chat in einem neuen Worktree.'
  if (chat.value.status === 'running') return 'Warte auf das Ende des Laufs.'
  return undefined
})
const branches = computed(() => s.chats.filter((one) => inProject(one) && !one.archived && one.parent === chat.value?.id))
const parent = computed(() => {
  const watcher = s.watchers.find((one) => inProject(one) && one.id === chat.value?.watcher)
  if (watcher && !s.is.serverMode) return { title: 'Vom Watcher · ' + chat.value?.agentName, open: () => go('E6', watcher.id) }
  const id = chat.value?.parent
  const prior = chatOf(id)
  if (prior && inProject(prior)) return { title: 'aus „' + prior.title + '“', open: () => go('C3', prior.id) }
  const pull = pullOf(id)
  if (pull && inProject(pull) && visiblePull(pull))
    return { title: 'Aus PR ' + pullName(pull) + ' · ' + pull.title, open: () => go('B2', pull.id) }
})
const actions = computed(() => here.value.panel === 'actions')
const more = computed({
  get: () => here.value.view === 'C8',
  set: (open: boolean) => {
    if (!open && here.value.view === 'C8') back()
  }
})
/** Zweigt die nächste Nachricht an dieser Antwort ab, statt am Ende weiterzuführen. */
const from = ref<number>()
const place = computed(() => {
  const id = chat.value?.id ?? ''
  if (chat.value?.request) return 'answer-' + id
  return from.value === undefined ? id : 'branch-' + id + '-' + from.value
})
const next = computed(() =>
  s.chats.find((one) => one !== chat.value && inProject(one) && !one.archived && one.status === 'needs-you')
)
const answered = ref(false)
const branchBlocked = computed(() =>
  from.value !== undefined && !s.is.canStart ? 'Erlaube am Rechner „Sessions starten“. Dein Entwurf bleibt stehen.' : undefined
)

/** Nach einer Antwort ist der nächste sinnvolle Schritt erreichbar, ohne die Tastatur zu öffnen. */
async function focusResult() {
  const place = here.value
  await nextTick()
  if (here.value !== place) return
  const root = document.querySelector('#phone')
  const target = root?.querySelector<HTMLElement>('[data-next]') ?? root?.querySelector<HTMLElement>('.messages > :last-child')
  if (target) {
    if (target.tagName !== 'BUTTON') target.tabIndex = -1
    target.focus({ preventScroll: true })
    target.scrollIntoView({ block: 'nearest' })
  }
}

const sent = ref(0)
function send(text: string) {
  const one = chat.value
  if (!one) return
  if (opening.value) {
    sent.value++
    beginIdea(one, text)
    return
  }
  if (one.request?.kind === 'question') return answer(text)
  if (from.value !== undefined) return branch(text)
  sent.value++
  postChat(one, text)
}
function restore() {
  const item = chat.value
  if (!item?.archived || !s.is.canApprove || s.is.offline) return
  item.archived = false
  say('Chat wiederhergestellt')
}
function branch(text: string) {
  if (!s.is.canStart || s.is.offline) return
  const one = chat.value!
  const made: Chat = {
    id: newId('zweig'),
    project: one.project,
    parent: one.id,
    title: titleFrom(text),
    gist: text,
    status: 'running',
    age: 'gerade eben',
    context: null,
    access: startAccess(one),
    model: one.model,
    provider: one.provider,
    agentName: one.agentName,
    worktree: one.worktree,
    ...(one.effort && { effort: one.effort }),
    // Die neue Session übernimmt das Gespräch. Erstellte Seiten gehören weiterhin zur Quelle.
    messages: [
      ...one.messages.slice(0, from.value! + 1).map(({ report: _report, evidence: _evidence, ...message }) => message),
      { from: 'me', text }
    ]
  }
  s.chats.splice(s.chats.indexOf(one) + 1, 0, made)
  from.value = undefined
  go('C3', made.id)
  reply(chatOf(made.id)!, 'In diesem Zweig gehe ich nur dieser Richtung nach. Der andere Chat bleibt, wie er ist.')
}
function answer(text: string) {
  if (!s.is.canApprove) return
  const one = chat.value!
  if (s.is.offline) return say('Getrennt. Antworten geht wieder, sobald der Rechner da ist.')
  if (s.first && one.id === firstChat && one.request) one.messages.push({ from: 'agent', text: one.request.text, prompt: true })
  one.request = undefined
  sent.value++
  delete s.drafts['answer-' + one.id]
  one.messages.push({ from: 'me', text, response: 'question' })
  answered.value = true
  void focusResult()
  if (s.first && one.id === firstChat) return recordGoal(one, text)
  reply(one, 'Danke, damit mache ich weiter.')
}
function approve(how: 'once' | 'session' | 'all' | 'no' | 'stop') {
  const one = chat.value!
  if (!s.is.canApprove || !one.request) return
  if (s.is.offline) return say('Getrennt. Freigeben geht erst wieder mit Verbindung.')
  sent.value++
  if (how === 'stop') {
    one.request = undefined
    answered.value = true
    void focusResult()
    return stop()
  }
  if (how === 'all') one.access = 'Alles erlauben'
  if (how === 'session') one.access = 'Erst fragen · 1 Ausnahme'
  const command = one.request?.command ?? 'Befehl'
  one.request = undefined
  one.messages.push({
    from: 'tool',
    approval: how,
    text:
      how === 'no'
        ? `Abgelehnt: ${command}`
        : `${how === 'once' ? 'Einmal' : how === 'session' ? 'Für diese Session' : 'Alles'} erlaubt: ${command}`,
    detail:
      how === 'all'
        ? 'alle weiteren Befehle in diesem Chat'
        : how === 'session'
          ? 'für diese Session'
          : how === 'once'
            ? 'einmal'
            : 'Der Agent weiß Bescheid.'
  })
  answered.value = true
  void focusResult()
  reply(
    one,
    how === 'no'
      ? 'Gut, dann lasse ich den Befehl weg und prüfe es von Hand.'
      : 'Alle 18 lokalen Tests sind grün. Die CI für #41 ist noch rot.'
  )
}
const confirmStop = ref(false)
// Hat sich der Lauf inzwischen erledigt, darf der Tipp nicht den folgenden Auftrag stoppen.
watch(
  () => chat.value?.messages.length,
  () => {
    confirmStop.value = false
  }
)
function interrupt() {
  if (s.is.offline) return say('Getrennt. Unterbrechen geht wieder mit Verbindung.')
  if (chat.value?.queued?.length) confirmStop.value = true
  else stop()
}
function stop() {
  const one = chat.value
  confirmStop.value = false
  if (!one || s.is.offline) return
  stopStudio(one)
  one.status = 'ready'
  one.messages.push({ from: 'tool', text: 'Auftrag unterbrochen', detail: 'von dir, am Handy' })
  sendNext(one)
}
function withdrawNext() {
  if (!chat.value || s.is.offline) return
  chat.value.queued?.shift()
  confirmStop.value = false
  say('Nachricht zurückgenommen. Der aktuelle Lauf geht weiter.')
}
function goNext() {
  if (!next.value) return
  answered.value = false
  const id = next.value.id
  s.way[s.way.length - 1] = { view: 'C3', id }
}
function key(name: string) {
  const one = chat.value!
  if (!one.terminal || one.status !== 'needs-you' || !s.is.canApprove || s.is.offline) return
  const prompt = 'Fortfahren? [j/N] '
  if (name === 'Enter') {
    const yes = one.terminalInput === 'j'
    one.terminal.splice(-1, 1, prompt + (yes ? 'j' : 'N'), yes ? 'Übertrage … fertig' : 'Abgebrochen. Nichts übertragen.', '$ █')
    one.status = 'ready'
    confirmEnter.value = false
    return
  }
  if (name === 'J' || name === 'N' || name === 'Esc') one.terminalInput = name === 'J' ? 'j' : name === 'N' ? 'n' : ''
  else return say('Hier gibt es keine Auswahl. Antworte mit J oder N.')
  one.terminal.splice(-1, 1, prompt + (one.terminalInput ?? '') + '█')
}
const confirmEnter = ref(false)
</script>

<template>
  <template v-if="chat">
    <ScreenTop :title="opening ? (s.first?.name ?? chat.title) : chat.title">
      <span v-if="opening" class="text-sm text-muted">Erster Chat</span>
      <StateWord v-else :word="chatWord(chat)" quiet />
      <template #end>
        <ChatTools
          v-if="!opening"
          :reading="chat"
          :shown="more ? (actions ? 'actions' : 'details') : undefined"
          @details="go('C8', chat.id)"
          @actions="go('C8', chat.id, 'actions')"
        />
      </template>
    </ScreenTop>

    <ScreenBody
      role="region"
      aria-label="Gespräch"
      :tabindex="opening || chat.terminal || chat.archived ? 0 : undefined"
      :at-end="opening || (studio && !revision?.result) ? undefined : chat.messages.length + (chat.queued?.length ?? 0)"
      :sent="sent"
    >
      <section v-if="opening" class="first-chat flex min-h-full flex-col gap-3 p-5" aria-label="Erste Idee">
        <p class="flex items-center gap-2 text-sm text-muted"><img class="size-7" :src="logo" alt="" />{{ assistant?.name }}</p>
        <h2 class="text-2xl leading-tight font-bold tracking-tight text-highlighted">Was wollen wir als Erstes bauen?</h2>
        <template v-if="!s.drafts[chat.id]?.trim()">
          <p>Mit deiner Idee beginnt die Projektkarte. Wir klären gemeinsam, woran du den Erfolg erkennst.</p>
          <div class="mt-auto grid gap-2">
            <p class="text-sm text-muted">Zum Beispiel „{{ exampleIdea }}“</p>
            <UButton block variant="soft" icon="i-lucide-bookmark" @click="s.drafts[chat.id] = exampleIdea"
              >Beispiel einsetzen</UButton
            >
          </div>
        </template>
        <p v-if="seedBlock" role="alert" class="text-sm text-warning">{{ seedBlock }}</p>
      </section>
      <pre
        v-else-if="chat.terminal"
        data-terminal
        tabindex="0"
        role="region"
        aria-label="Terminalausgabe"
        class="m-3 overflow-x-auto rounded-lg border border-default bg-muted p-3 font-mono text-sm leading-6 text-default"
        >{{ chat.terminal.join('\n') }}</pre>
      <div v-else role="log" aria-label="Chatverlauf" class="messages grid gap-4 px-4 py-5">
        <UButton
          v-if="parent"
          class="justify-self-start -ml-2 !justify-start text-left font-normal"
          size="sm"
          variant="ghost"
          icon="i-lucide-corner-left-up"
          @click="parent.open"
          >{{ parent.title }}</UButton
        >
        <UButton
          v-if="chat.id === firstChat"
          class="justify-self-start text-sm -ml-2"
          icon="i-lucide-workflow"
          variant="ghost"
          @click="((s.mapFocus = firstChat), (s.mapView = undefined), go('C2'))"
          >Erste Idee auf der Karte</UButton
        >
        <template v-for="(message, index) in chat.messages" :key="index">
          <div
            v-if="message.from === 'me'"
            :data-evidence="message.evidence"
            class="ml-10 justify-self-end rounded-2xl rounded-br-md bg-accented px-4 py-2.5"
          >
            {{ message.text }}
            <span v-if="message.pending" class="mt-1 flex items-center gap-1 text-sm font-semibold text-warning"
              ><UIcon name="i-lucide-clock" class="size-4" />Unbestätigt, geht mit der Verbindung ab</span
            >
          </div>
          <ContextReceipt
            v-else-if="message.transfer"
            :transfer="message.transfer"
            :title="message.text"
            :place="chat.id + '-' + index"
          />
          <UCollapsible v-else-if="message.from === 'tool'">
            <UButton
              color="neutral"
              variant="ghost"
              size="sm"
              icon="i-lucide-wrench"
              trailing-icon="i-lucide-chevron-down"
              class="-ml-2 max-w-full"
              ><span class="min-w-0 text-left font-normal">{{ message.text }}</span></UButton
            >
            <template #content><p class="pl-9 text-sm whitespace-pre-line text-muted">{{ message.detail }}</p></template>
          </UCollapsible>
          <div v-else>
            <p class="leading-relaxed">{{ message.text }}</p>
            <div
              v-if="!message.prompt && (message.report || (!chat.archived && !chat.readOnly && !chat.request && s.is.canStart))"
              class="mt-1 -ml-2 flex flex-wrap"
            >
              <UButton
                v-if="message.report"
                size="sm"
                square
                color="neutral"
                variant="ghost"
                icon="i-lucide-file-text"
                :aria-label="'Bericht öffnen · ' + message.report.title"
                :title="message.report.title"
                @click="go('C8', chat.id, 'report')"
              />
              <template v-if="!chat.archived && !chat.readOnly && !chat.request && s.is.canStart">
                <UButton
                  size="sm"
                  :color="from === index ? 'primary' : 'neutral'"
                  :variant="from === index ? 'soft' : 'ghost'"
                  :icon="from === index ? 'i-lucide-check' : 'i-lucide-git-branch'"
                  :class="from !== index && 'text-muted'"
                  :aria-pressed="from === index"
                  @click="from = from === index ? undefined : index"
                  >Abzweigen</UButton
                >
                <UButton
                  size="sm"
                  color="neutral"
                  variant="ghost"
                  icon="i-lucide-copy"
                  square
                  class="text-muted"
                  aria-label="Antwort kopieren"
                  @click="copyText(message.text)"
                />
              </template>
            </div>
          </div>
        </template>
        <RowButton
          v-for="one in branches"
          :key="one.id"
          :return-id="one.id"
          class="rounded-lg border border-default"
          icon="i-lucide-git-branch"
          :title="'Zweig: ' + one.title"
          @click="go('C3', one.id)"
          plain
        >
          <StateWord :word="statusWords[one.status]" quiet />
        </RowButton>
        <p v-if="chat.status === 'running'" class="flex items-center gap-2 text-sm text-info">
          <UIcon name="i-lucide-loader-circle" class="size-4 animate-spin" />arbeitet, zuletzt: Dateien gelesen
        </p>
        <div
          v-for="(text, index) in chat.queued"
          :key="`q${index}`"
          class="ml-10 rounded-2xl border border-dashed border-accented px-4 py-2 text-muted"
        >
          <p class="wrap-anywhere">{{ text }}</p>
          <div class="flex flex-wrap items-center justify-between gap-x-2 text-sm">
            <span>wartet auf das Ende des Laufs</span
            ><UButton size="sm" color="neutral" variant="ghost" :disabled="s.is.offline" @click="chat.queued?.splice(index, 1)"
              >Zurücknehmen</UButton
            >
          </div>
        </div>
        <section v-if="assigned" class="grid gap-2">
          <UButton v-if="job?.state === 'ready' && job.kind === 'design'" block @click="go('B8', assigned.id)"
            >Entwurf prüfen</UButton
          >
          <UButton v-if="job?.state === 'ready' && job.ticket" block @click="go('B6', job.ticket)">{{
            job.kind === 'plan' ? 'Umsetzungsticket öffnen' : 'Ergebnis prüfen'
          }}</UButton>
          <UButton block variant="soft" icon="i-lucide-git-pull-request" @click="go('B2', assigned.id)"
            >Zum PR {{ pullName(assigned) }}</UButton
          >
        </section>
        <div v-if="pullAction === 'check'" class="grid gap-1">
          <p role="status" class="text-sm text-warning">Noch keine Bestätigung von GitHub.</p>
          <UButton block data-return="PR erstellen" variant="soft" icon="i-lucide-search" @click="go('C7', chat.id)"
            >PR-Status prüfen</UButton
          >
        </div>
        <UButton
          v-if="
            !chat.archived &&
            chat.idea &&
            chat.messages.length > 1 &&
            (chat.id !== firstChat || chat.messages.some((message) => message.response === 'question'))
          "
          block
          color="primary"
          variant="soft"
          icon="i-lucide-file-text"
          @click="go('C5', chat.id)"
          >Entwurf ansehen</UButton
        >
      </div>
      <StudioSample v-if="studio" class="mx-4 mb-4" />
    </ScreenBody>

    <ScreenDock v-if="chat.archived" class="form-actions grid">
      <p class="text-sm text-muted">Nur lesen. Der Chat bleibt auf der Projektkarte.</p>
      <UButton v-if="s.is.canApprove" :disabled="s.is.offline" block icon="i-lucide-archive-restore" @click="restore"
        >Wiederherstellen</UButton
      >
    </ScreenDock>
    <ScreenDock v-else-if="chat.readOnly" class="form-actions grid">
      <p class="text-sm text-muted">Nur lesen. Der Chat läuft im Terminal am Rechner.</p>
      <UButton v-if="s.is.canStart" block variant="soft" icon="i-lucide-corner-down-right" @click="go('C4', chat.id)"
        >In neuem Chat fortsetzen</UButton
      >
    </ScreenDock>
    <ScreenDock v-else-if="chat.terminal" class="form-actions grid">
      <p v-if="!s.is.canApprove" class="text-sm text-muted">
        Tippen braucht das Recht „Freigaben und Terminaleingaben“. Du vergibst es am Rechner.
      </p>
      <p v-else-if="s.is.offline" role="status" class="text-sm text-muted">
        Getrennt. Verbinde den Rechner, um das Terminal zu bedienen.
      </p>
      <p v-else-if="chat.status !== 'needs-you'" role="status" class="text-sm text-muted">Das Skript ist beendet.</p>
      <div v-else class="grid grid-cols-3 gap-1">
        <UButton v-for="name in ['J', 'N', 'Esc']" :key="name" color="neutral" variant="soft" @click="key(name)">{{
          name
        }}</UButton>
        <UButton aria-label="Pfeil nach oben" icon="i-lucide-arrow-up" color="neutral" variant="soft" @click="key('up')" />
        <UButton aria-label="Pfeil nach unten" icon="i-lucide-arrow-down" color="neutral" variant="soft" @click="key('down')" />
        <UButton @click="confirmEnter = true">Enter</UButton>
      </div>
    </ScreenDock>
    <ApprovalCard v-else-if="chat.request?.kind === 'approval'" :request="chat.request" @decide="approve" />
    <div v-else-if="chat.request" class="grid min-h-0 gap-2 overflow-auto px-3 pt-2">
      <h2 data-question tabindex="-1" class="font-semibold text-highlighted">{{ chat.request.text }}</h2>
      <p v-if="!s.is.canApprove" role="alert">Erlaube am Rechner „Freigaben und Terminaleingaben“.</p>
      <template v-else>
        <UButton
          v-for="option in chat.request.options"
          :key="option"
          block
          color="neutral"
          variant="outline"
          @click="answer(option)"
          >{{ option }}</UButton
        >
      </template>
    </div>
    <MessageBox
      v-if="
        !chat.archived &&
        !chat.readOnly &&
        !chat.terminal &&
        (!chat.request || (chat.request.kind === 'question' && s.is.canApprove))
      "
      :place="place"
      :blocked="opening ? seedBlock : branchBlocked"
      :access="from !== undefined ? startAccess(chat) : (chat.access ?? 'Erst fragen')"
      :running="chat.status === 'running'"
      attach
      :label="opening ? 'Deine Idee' : from !== undefined ? 'Neuer Zweig' : chat.request ? 'Eigene Antwort' : 'Nachricht'"
      @send="send"
      @stop="interrupt"
    >
      <template #above>
        <p v-if="branchBlocked" role="alert" class="text-sm text-warning">{{ branchBlocked }}</p>
        <div v-if="from !== undefined" class="mb-2 flex items-center gap-2 rounded-lg bg-primary/10 py-1 pr-1 pl-3 text-sm">
          <UIcon name="i-lucide-git-branch" class="size-4 text-primary" /><span class="min-w-0 flex-1"
            >Zweig ab „{{ titleFrom(chat.messages[from]?.text ?? '', 24) }}“</span
          >
          <UButton
            icon="i-lucide-x"
            color="neutral"
            variant="ghost"
            square
            aria-label="Nicht abzweigen"
            @click="from = undefined"
          />
        </div>
        <UButton
          v-else-if="answered && next"
          data-next
          block
          color="warning"
          variant="soft"
          class="mb-2"
          trailing-icon="i-lucide-arrow-right"
          @click="goNext"
          ><span class="min-w-0 wrap-anywhere whitespace-normal">Nächste: {{ next.title }}</span></UButton
        >
      </template>
      <template #beside>
        <UButton
          v-if="pullAction === 'create' && from === undefined && !chat.request"
          class="create-pull relative"
          square
          icon="i-lucide-git-pull-request-create"
          :aria-label="'PR erstellen, ' + changeCount(files)"
          data-return="PR erstellen"
          title="PR erstellen"
          :aria-disabled="!!blocked"
          @click="blocked ? say(blocked) : go('C7', chat.id)"
          ><UBadge
            aria-hidden="true"
            size="sm"
            variant="solid"
            class="absolute -right-0.5 bottom-[28px] w-max min-w-[16px] justify-center rounded-full whitespace-nowrap px-[4px] py-0 text-[length:min(var(--text-xs),16px)] leading-tight font-bold text-inverted"
            >{{ files > 99 ? '99+' : files }}</UBadge
          ></UButton
        >
      </template>
    </MessageBox>

    <BottomSheet
      v-model:open="confirmStop"
      title="Lauf unterbrechen?"
      description="Nach dem Stopp geht die nächste Nachricht automatisch ab."
    >
      <p class="mb-3 rounded-lg bg-elevated p-3">{{ chat.queued?.[0] }}</p>
      <div class="grid gap-2">
        <UButton block color="neutral" variant="outline" @click="confirmStop = false">Abbrechen</UButton>
        <UButton block color="neutral" variant="outline" :disabled="s.is.offline" @click="withdrawNext"
          >Nachricht zurücknehmen</UButton
        >
        <UButton block color="warning" :disabled="s.is.offline" @click="stop">Unterbrechen und senden</UButton>
      </div>
    </BottomSheet>

    <BottomSheet
      v-model:open="more"
      :title="look('C8')?.heading || (actions ? 'Mehr zum Chat' : 'Angaben zum Chat')"
      :description="chat.title"
    >
      <ChatActions v-if="more && actions" :chat="chat" />
      <ChatDetails v-else-if="more" :chat="chat" :blocked="blocked" :report="here.panel === 'report'" />
    </BottomSheet>
    <BottomSheet
      v-model:open="confirmEnter"
      title="Enter senden?"
      :description="
        chat.terminalInput === 'j'
          ? 'Antwort j. Das Skript überträgt nach staging.shop.example.'
          : 'Antwort N. Das Skript bricht ab und überträgt nichts.'
      "
    >
      <div class="grid grid-cols-2 gap-2">
        <UButton @click="key('Enter')">Enter senden</UButton
        ><UButton color="neutral" variant="outline" @click="confirmEnter = false">Abbrechen</UButton>
      </div>
    </BottomSheet>
  </template>
  <UEmpty
    v-else
    class="m-auto"
    icon="i-lucide-message-circle"
    title="Diesen Chat gibt es nicht mehr"
    variant="naked"
    :actions="[{ label: 'Zu den Chats', onClick: () => openTab('C1') }]"
  />
</template>
