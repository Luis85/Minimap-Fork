<script setup lang="ts">
/** Ein Chat (C3) mit seinen Sonderformen „Nur lesen“ und Terminal, dazu „Mehr“ (C8) als Blatt darüber. */
import { computed, nextTick, ref } from 'vue'
import type { Message } from '../data'
import ApprovalCard from '../parts/ApprovalCard.vue'
import ChatDetails from '../parts/ChatDetails.vue'
import BottomSheet from '../parts/BottomSheet.vue'
import MessageBox from '../parts/MessageBox.vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import StateWord from '../parts/StateWord.vue'
import { statusWords } from '../parts/words'
import {
  back,
  swap,
  copyText,
  folderOf,
  chatOf,
  go,
  here,
  inProject,
  newId,
  openTab,
  pullName,
  pullOf,
  reply,
  s,
  say,
  pathTo
} from '../store'

const chat = computed(() => chatOf(here.value.id))
const pull = computed(() => pullOf(chat.value?.pull))
const blocked = computed(() => {
  if (!chat.value) return
  if (s.is.noBacklog) return 'Das Backlog ist am Rechner ausgeschaltet.'
  if (s.is.noGit) return 'Dieser Ordner hat kein Git. Plane den PR lokal im Backlog.'
  if (folderOf(chat.value) === 'Hauptordner') return 'Im Hauptordner geht das nicht. Beginne einen Chat in einem neuen Worktree.'
  if (chat.value.status === 'running') return 'Warte auf das Ende des Laufs.'
  return undefined
})
const branches = computed(() => s.chats.filter((one) => inProject(one) && one.parent === chat.value?.id))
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
const next = computed(() => s.chats.find((one) => one !== chat.value && inProject(one) && one.status === 'needs-you'))
const answered = ref(false)
const naming = ref(false)
const removing = ref(false)

function send(text: string) {
  const one = chat.value
  if (!one) return
  if (one.request?.kind === 'question') return answer(text)
  if (from.value !== undefined) return branch(text)
  const message: Message = { from: 'me', text }
  if (s.is.offline) message.pending = true
  if (one.status === 'running' && !s.is.offline) {
    one.queued = [...(one.queued ?? []), text]
    return
  }
  one.messages.push(message)
  if (!message.pending) reply(one, 'Ist notiert. Ich baue es ein und melde mich mit dem Ergebnis.')
}
function branch(text: string) {
  const one = chat.value!
  const made = {
    ...one,
    id: newId('zweig'),
    title: text.slice(0, 42),
    gist: text,
    parent: one.id,
    pull: undefined,
    favorite: false,
    createdByAgent: false,
    group: undefined,
    request: undefined,
    queued: [],
    activity: undefined,
    subscriptions: [],
    wake: false,
    messages: [...one.messages.slice(0, from.value! + 1), { from: 'me' as const, text }]
  }
  s.chats.splice(s.chats.indexOf(one) + 1, 0, made)
  from.value = undefined
  go('C3', made.id)
  reply(chatOf(made.id)!, 'In diesem Zweig gehe ich nur dieser Richtung nach. Der andere Chat bleibt, wie er ist.')
}
function answer(text: string) {
  const one = chat.value!
  if (s.is.offline) return say('Getrennt. Antworten geht wieder, sobald der Rechner da ist.')
  one.request = undefined
  delete s.drafts['answer-' + one.id]
  one.messages.push({ from: 'me', text })
  answered.value = true
  reply(one, 'Danke, damit mache ich weiter.')
}
function approve(how: 'once' | 'session' | 'all' | 'no' | 'stop') {
  const one = chat.value!
  if (s.is.offline) return say('Getrennt. Freigeben geht erst wieder mit Verbindung.')
  if (how === 'stop') {
    one.request = undefined
    answered.value = true
    return stop()
  }
  if (how === 'all') one.access = 'Alles erlauben'
  const command = one.request?.command ?? 'Befehl'
  one.request = undefined
  one.messages.push({
    from: 'tool',
    text: how === 'no' ? `Abgelehnt: ${command}` : `Erlaubt: ${command}`,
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
  reply(
    one,
    how === 'no'
      ? 'Gut, dann lasse ich den Befehl weg und prüfe es von Hand.'
      : 'Alle 18 Tests sind grün. Ich trage das Ergebnis im Ticket ein.'
  )
}
function stop() {
  const one = chat.value!
  one.status = 'ready'
  one.messages.push({ from: 'tool', text: 'Auftrag unterbrochen', detail: 'von dir, am Handy' })
}
function goNext() {
  if (!next.value) return
  answered.value = false
  const id = next.value.id
  s.way[s.way.length - 1] = { view: 'C3', id }
}
function archive() {
  const id = chat.value?.id
  s.chats = s.chats.filter((one) => !pathTo(one.id).some((item) => item.id === id))
  s.last = undefined
  openTab('C1')
  say('Archiviert')
}
function key(name: string) {
  const one = chat.value!
  if (!s.is.canApprove || s.is.offline) return
  if (name === 'Enter') {
    one.terminal = [...(one.terminal ?? []).slice(0, -1), 'Fortfahren? [j/N] j', 'Übertrage … fertig', '$ █']
    one.status = 'ready'
    confirmEnter.value = false
  } else one.terminal = [...(one.terminal ?? []).slice(0, -1), 'Fortfahren? [j/N] j█']
}
const confirmEnter = ref(false)
const title = ref('')
async function rename() {
  title.value = chat.value?.title ?? ''
  naming.value = true
  await nextTick()
}
</script>

<template>
  <template v-if="chat">
    <ScreenTop :title="chat.title">
      <StateWord :word="statusWords[chat.status]" quiet />
      <template #end>
        <UButton
          v-if="pull && !s.is.noBacklog && !(s.is.noGit && pull.number)"
          color="neutral"
          variant="soft"
          class="chat-link px-2"
          :aria-label="`Pull Request ${pullName(pull)} öffnen`"
          @click="go('B2', pull.id)"
          ><UIcon name="i-lucide-git-pull-request" class="size-5" />{{ pullName(pull) }}</UButton
        >
        <UButton
          icon="i-lucide-ellipsis"
          color="neutral"
          variant="ghost"
          square
          aria-label="Mehr zum Chat"
          @click="go('C8', chat.id)"
        />
      </template>
    </ScreenTop>

    <ScreenBody :at-end="chat.messages.length + (chat.queued?.length ?? 0)">
      <pre
        v-if="chat.terminal"
        data-terminal
        class="m-3 overflow-x-auto rounded-lg border border-default bg-muted p-3 font-mono text-sm leading-6 text-default"
        >{{ chat.terminal.join('\n') }}</pre>
      <div v-else class="messages grid gap-4 px-4 py-5">
        <button
          v-if="chat.parent && (chatOf(chat.parent) || (!s.is.noBacklog && !(s.is.noGit && pullOf(chat.parent)?.number)))"
          type="button"
          class="flex min-h-11 items-center gap-2 text-left text-sm text-primary"
          @click="chatOf(chat.parent) ? go('C3', chat.parent) : go('B2', chat.parent)"
        >
          <UIcon name="i-lucide-corner-left-up" class="size-4" />aus „{{
            chatOf(chat.parent)?.title ?? pullOf(chat.parent)?.title
          }}“
        </button>
        <template v-for="(message, index) in chat.messages" :key="index">
          <div v-if="message.from === 'me'" class="ml-10 justify-self-end rounded-2xl rounded-br-md bg-accented px-4 py-2.5">
            {{ message.text }}
            <span v-if="message.pending" class="mt-1 flex items-center gap-1 text-sm font-semibold text-warning"
              ><UIcon name="i-lucide-clock" class="size-4" />Unbestätigt, geht mit der Verbindung ab</span
            >
          </div>
          <UCollapsible v-else-if="message.from === 'tool'">
            <UButton
              color="neutral"
              variant="ghost"
              size="sm"
              icon="i-lucide-wrench"
              trailing-icon="i-lucide-chevron-down"
              class="-ml-2 max-w-full"
              ><span class="truncate font-normal">{{ message.text }}</span></UButton
            >
            <template #content><p class="pl-9 text-sm whitespace-pre-line text-muted">{{ message.detail }}</p></template>
          </UCollapsible>
          <div v-else>
            <p class="leading-relaxed">{{ message.text }}</p>
            <div v-if="!chat.readOnly && !chat.request && s.is.canStart" class="mt-1 -ml-2 flex">
              <UButton size="sm" color="neutral" variant="ghost" icon="i-lucide-git-branch" class="text-muted" @click="from = index"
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
            </div>
          </div>
        </template>
        <button
          v-for="one in branches"
          :key="one.id"
          type="button"
          class="flex min-h-11 items-center gap-2 rounded-lg border border-default px-3 text-left text-sm"
          @click="go('C3', one.id)"
        >
          <UIcon name="i-lucide-git-branch" class="size-4 shrink-0 text-muted" /><span class="min-w-0 flex-1 wrap-anywhere py-1"
            >Zweig: {{ one.title }}</span
          ><StateWord :word="statusWords[one.status]" quiet />
        </button>
        <p v-if="chat.status === 'running'" class="flex items-center gap-2 text-sm text-info">
          <UIcon name="i-lucide-loader-circle" class="size-4 animate-spin" />arbeitet, zuletzt: Dateien gelesen
        </p>
        <div
          v-for="(text, index) in chat.queued"
          :key="`q${index}`"
          class="ml-10 rounded-2xl border border-dashed border-accented px-4 py-2 text-muted"
        >
          {{ text }}
          <div class="flex items-center justify-between gap-2 text-sm">
            <span>wartet auf das Ende des Laufs</span
            ><UButton size="sm" color="neutral" variant="ghost" @click="chat.queued?.splice(index, 1)">Zurücknehmen</UButton>
          </div>
        </div>
        <UButton
          v-if="chat.idea && chat.messages.length > 1"
          block
          color="primary"
          variant="soft"
          icon="i-lucide-file-text"
          @click="go('C5', chat.id)"
          >Entwurf ansehen</UButton
        >
      </div>
    </ScreenBody>

    <div v-if="chat.readOnly" class="grid gap-2 border-t border-default p-3">
      <p class="text-sm text-muted">Nur lesen. Der Chat läuft im Terminal am Rechner.</p>
      <UButton v-if="s.is.canStart" block variant="soft" icon="i-lucide-corner-down-right" @click="go('C4', chat.id)"
        >In neuem Chat fortsetzen</UButton
      >
    </div>
    <div v-else-if="chat.terminal" class="border-t border-default p-3">
      <p v-if="!s.is.canApprove" class="text-sm text-muted">
        Tippen braucht das Recht „Freigaben und Terminaleingaben“. Du vergibst es am Rechner.
      </p>
      <p v-else-if="s.is.offline" role="status" class="text-sm text-muted">
        Getrennt. Verbinde den Rechner, um das Terminal zu bedienen.
      </p>
      <div v-else class="flex flex-wrap gap-2">
        <UButton
          v-for="name in ['J', '↑', '↓', 'Esc']"
          :key="name"
          color="neutral"
          variant="soft"
          class="min-w-12"
          @click="key(name)"
          >{{ name }}</UButton
        >
        <UButton class="flex-1" @click="confirmEnter = true">Enter</UButton>
      </div>
    </div>
    <ApprovalCard v-else-if="chat.request?.kind === 'approval'" :request="chat.request" @decide="approve" />
    <div v-else-if="chat.request" class="grid min-h-0 gap-2 overflow-auto px-3 pt-2">
      <h2 class="font-semibold text-highlighted">{{ chat.request.text }}</h2>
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
      v-if="!chat.readOnly && !chat.terminal && (!chat.request || (chat.request.kind === 'question' && s.is.canApprove))"
      :place="place"
      :access="chat.access ?? 'Erst fragen'"
      :running="chat.status === 'running'"
      attach
      :label="from !== undefined ? 'Neuer Zweig' : chat.request ? 'Eigene Antwort' : 'Nachricht'"
      @send="send"
      @stop="stop"
    >
      <template #above>
        <div v-if="from !== undefined" class="mb-2 flex items-center gap-2 rounded-lg bg-primary/10 py-1 pr-1 pl-3 text-sm">
          <UIcon name="i-lucide-git-branch" class="size-4 text-primary" /><span class="min-w-0 flex-1 truncate"
            >Neuer Zweig ab „{{ chat.messages[from]?.text }}“</span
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
          block
          color="warning"
          variant="soft"
          class="mb-2"
          trailing-icon="i-lucide-arrow-right"
          @click="goNext"
          ><span class="truncate">Nächste: {{ next.title }}</span></UButton
        >
      </template>
      <template #beside>
        <UButton
          v-if="!s.is.noBacklog && s.is.canStart && !pull && !chat.idea && from === undefined && !chat.request"
          class="create-pull"
          square
          icon="i-lucide-git-pull-request-create"
          aria-label="PR erstellen"
          title="PR erstellen"
          :aria-disabled="!!blocked"
          @click="blocked ? say(blocked) : go('C7', chat.id)"
        />
      </template>
    </MessageBox>

    <BottomSheet v-model:open="more" :title="chat.title" :description="chat.gist">
      <ChatDetails :chat="chat" :blocked="blocked">
        <div class="grid gap-1">
          <UButton block color="neutral" variant="ghost" icon="i-lucide-route" class="!justify-start" @click="swap('C6', chat.id)"
            >Pfad: wie es dazu kam</UButton
          >
          <UButton block color="neutral" variant="ghost" icon="i-lucide-pencil" class="!justify-start" @click="rename"
            >Umbenennen</UButton
          >
          <UFormField v-if="naming" label="Name" class="px-2 pb-2">
            <div class="flex gap-2">
              <UInput v-model="title" /><UButton @click="((chat.title = title.trim() || chat.title), (naming = false))"
                >Sichern</UButton
              >
            </div>
          </UFormField>
          <div class="px-4"><USwitch v-model="chat.wake" label="Bei Änderung wecken" /></div>
          <p v-if="chat.wake" class="px-4 pb-2 text-sm text-muted">
            Ändert sich src/suche/index.ts, bekommt der Chat eine Nachricht von dir.
          </p>
          <UButton block color="neutral" variant="ghost" icon="i-lucide-megaphone" class="!justify-start" @click="swap('F1')"
            >Feedback zu Minimap</UButton
          >
          <UButton
            v-if="s.is.canApprove && !removing"
            block
            color="error"
            variant="ghost"
            icon="i-lucide-archive"
            class="!justify-start"
            :disabled="chat.status === 'running'"
            @click="removing = true"
            >Archivieren</UButton
          >
          <div v-if="removing" class="grid gap-2 rounded-lg bg-error/10 p-3">
            <p>Der Chat und seine Zweige verschwinden aus der Liste. Am Rechner holst du sie zurück.</p>
            <div class="grid grid-cols-2 gap-2">
              <UButton color="error" @click="archive">Archivieren</UButton
              ><UButton color="neutral" variant="outline" @click="removing = false">Abbrechen</UButton>
            </div>
          </div>
        </div>
      </ChatDetails>
    </BottomSheet>
    <BottomSheet
      v-model:open="confirmEnter"
      title="Enter senden?"
      description="Das Skript überträgt dann nach staging.shop.example."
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
