<script setup lang="ts">
/**
 * Die Chats eines Projekts (C1). Jedes Gespräch behält seinen Platz (remote-control/210): Man zieht es nach langem
 * Druck oder verschiebt es über sein Menü. Zweige stehen unter ihrem Ursprung und gehen mit.
 */
import { computed, onBeforeUnmount, ref } from 'vue'
import type { Chat } from '../data'
import { look } from '../review'
import { pendingReview } from '../first-project'
import GroupTitle from '../parts/GroupTitle.vue'
import BottomSheet from '../parts/BottomSheet.vue'
import NativeField from '../parts/NativeField.vue'
import MessageBox from '../parts/MessageBox.vue'
import RowButton from '../parts/RowButton.vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import StateWord from '../parts/StateWord.vue'
import { statusWords } from '../parts/words'
import { folderOf, isPull, pathTo, linked, go, inProject, projectName, pullName, pullOf, s, say } from '../store'

const arranging = ref(false)
const questions = computed({
  get: () => s.questions[s.project ?? ''] ?? (shown.value.length > 0 && !!look('C1')?.questions),
  set: (value: boolean) => {
    if (s.project) s.questions[s.project] = value
  }
})
const shown = computed(() => s.chats.filter((one) => inProject(one) && !one.archived))
/** Der oberste Chat eines Gesprächs; Pull Requests dazwischen werden übersprungen. */
function rootOf(chat: Chat): Chat {
  return pathTo(chat.id).find((one): one is Chat => !isPull(one) && !one.archived && inProject(one)) ?? chat
}
const roots = computed(() => shown.value.filter((chat) => rootOf(chat) === chat))
const groups = computed(() => {
  const named = [...new Set(roots.value.flatMap(({ favorite, group }) => (!favorite && group ? [group] : [])))]
  return [
    { key: 'favorites', title: 'Favoriten', chats: roots.value.filter((chat) => chat.favorite) },
    ...named.map((title) => ({
      key: 'group-' + title,
      title,
      chats: roots.value.filter((chat) => !chat.favorite && chat.group === title)
    })),
    { key: 'other', title: 'Chats', chats: roots.value.filter((chat) => !chat.favorite && !chat.group) }
  ]
    .map((group) => ({
      ...group,
      chats: group.chats.filter((root) => !questions.value || [root, ...branches(root)].some((chat) => chat.status === 'needs-you'))
    }))
    .filter(({ chats }) => chats.length)
})
const branches = (root: Chat) =>
  shown.value.filter((chat) => chat !== root && (!questions.value || chat.status === 'needs-you') && rootOf(chat) === root)

function promptOf(chat: Chat): string | undefined {
  if (chat.request) return chat.request.text
  if (pendingReview.value?.chat === chat.id) return 'Erfüllt Stand ' + pendingReview.value.number + ' das Prüfziel?'
  if (chat.terminal && chat.status === 'needs-you') return 'Terminal · Fortfahren? [j/N]'
  return undefined
}

function canMove(chat: Chat, by: number) {
  if (questions.value || !s.is.canApprove) return false
  const group = groups.value.find((entry) => entry.chats.includes(chat))
  return !!group?.chats[group.chats.indexOf(chat) + by]
}

/** Tauscht den Platz mit dem Nachbarn derselben Gruppe. */
function move(chat: Chat, by: -1 | 1) {
  if (!canMove(chat, by)) return
  const mates = groups.value.find(({ chats }) => chats.includes(chat))?.chats ?? []
  const other = mates[mates.indexOf(chat) + by]
  if (!other) return
  const [one, two] = [s.chats.indexOf(chat), s.chats.indexOf(other)]
  s.chats[one] = other
  s.chats[two] = chat
}
const editing = ref<Chat>()
const groupName = ref('')
const savedGroups = computed(() => [...new Set(roots.value.flatMap((one) => (one.group ? [one.group] : [])))])
function changeGroup(group: string) {
  if (!editing.value || !s.is.canApprove) return
  editing.value.group = group.trim() || undefined
  editing.value.favorite = false
  editing.value = undefined
}
const menu = (chat: Chat) => [
  {
    label: chat.favorite ? 'Kein Favorit mehr' : 'Favorit',
    icon: 'i-lucide-star',
    onSelect: () => (chat.favorite = !chat.favorite)
  },
  {
    label: 'Gruppe wählen',
    icon: 'i-lucide-folder',
    onSelect: () => {
      editing.value = chat
      groupName.value = chat.group ?? ''
    }
  },
  { label: 'Nach oben', icon: 'i-lucide-chevron-up', disabled: !canMove(chat, -1), onSelect: () => move(chat, -1) },
  { label: 'Nach unten', icon: 'i-lucide-chevron-down', disabled: !canMove(chat, 1), onSelect: () => move(chat, 1) }
]

const dragged = ref<string>()
let hold: ReturnType<typeof setTimeout> | undefined
let from = 0
let startX = 0
onBeforeUnmount(() => clearTimeout(hold))
function press(event: PointerEvent, chat: Chat) {
  clearTimeout(hold)
  if (!s.is.canApprove || !event.isPrimary || event.pointerType === 'mouse' || event.button !== 0) return
  startX = event.clientX
  from = event.clientY
  const row = event.currentTarget as HTMLElement
  hold = setTimeout(() => {
    if (!row.isConnected) return
    if (questions.value) return say('Öffne erst alle Chats, um die Reihenfolge zu ändern.')
    row.setPointerCapture(event.pointerId)
    dragged.value = chat.id
  }, 450)
}
function drag(event: PointerEvent, chat: Chat) {
  if (!dragged.value) {
    if (Math.hypot(event.clientY - from, event.clientX - startX) > 8) clearTimeout(hold)
    return
  }
  if (dragged.value !== chat.id || !s.is.canApprove || questions.value) return
  const box = (event.currentTarget as HTMLElement).closest('.overflow-y-auto')
  const bounds = box?.getBoundingClientRect()
  if (box && bounds) {
    if (event.clientY < bounds.top + 44) box.scrollBy(0, -16)
    if (event.clientY > bounds.bottom - 44) box.scrollBy(0, 16)
  }
  const way = event.clientY - from
  if (Math.abs(way) < 52) return
  move(chat, way < 0 ? -1 : 1)
  from = event.clientY
}
function release() {
  clearTimeout(hold)
  if (dragged.value) setTimeout(() => (dragged.value = undefined))
}
function open(chat: Chat) {
  if (dragged.value) return
  go('C3', chat.id)
}
function begin() {
  go('C4')
}
const swallow = (event: TouchEvent) => dragged.value && event.cancelable && event.preventDefault()
</script>

<template>
  <ScreenTop :project="projectName(s.project)" title="Chats" root>
    <template #end>
      <UButton icon="i-lucide-workflow" color="neutral" variant="ghost" @click="go('C2')">Karte</UButton>
    </template>
  </ScreenTop>
  <div v-if="shown.length" class="chat-tools flex items-center justify-between gap-1 px-3 text-sm">
    <UButton
      size="sm"
      :variant="questions ? 'soft' : 'ghost'"
      :color="questions ? 'warning' : 'neutral'"
      :aria-pressed="questions"
      icon="i-lucide-message-circle-question"
      @click="questions = !questions"
      >Braucht dich · {{ shown.filter((chat) => chat.status === 'needs-you').length }}</UButton
    >
    <UButton
      v-if="s.is.canApprove && !questions"
      size="sm"
      color="neutral"
      variant="ghost"
      icon="i-lucide-arrow-up-down"
      @click="arranging = !arranging"
      >{{ arranging ? 'Fertig' : 'Ordnen' }}</UButton
    >
  </div>
  <ScreenBody :key="String(questions)" :section="questions ? 'waiting' : 'all'">
    <UEmpty
      v-if="questions && !groups.length"
      title="Keine offenen Fragen"
      variant="naked"
      :actions="[{ label: 'Alle Chats', onClick: () => (questions = false) }]"
    />
    <p v-if="shown.length && !s.is.canStart" class="px-4 py-2 text-sm text-muted">
      Für neue Chats am Rechner „Sessions starten“ erlauben.
    </p>
    <UEmpty
      v-if="s.first?.blank"
      title="Was wollen wir als Erstes bauen?"
      variant="naked"
      :actions="[{ label: 'Ersten Chat öffnen', onClick: () => go('C3', s.first?.blank?.id) }]"
    />
    <UEmpty
      v-else-if="!shown.length"
      class="mt-8"
      icon="i-lucide-message-circle"
      title="Noch keine Chats"
      :description="
        s.is.canStart
          ? 'Schreib unten, was entstehen soll. Die erste Nachricht beginnt einen Chat.'
          : 'Dieses Handy darf keine Chats beginnen. Erlaube am Rechner „Sessions starten“.'
      "
      variant="naked"
    />
    <p v-if="!s.is.canApprove && shown.some(promptOf)" class="px-4 py-2 text-sm text-muted">
      Antworten und Freigaben sind am Rechner möglich. Diesem Handy fehlt das Recht „Freigaben und Terminaleingaben“.
    </p>
    <p v-if="questions && groups.length && s.is.canApprove" class="px-4 py-1 text-sm text-muted">Zum Ordnen alle Chats zeigen.</p>
    <div class="px-2 pb-4">
      <section v-for="group in groups" :key="group.key">
        <GroupTitle>{{ group.title }}</GroupTitle>
        <TransitionGroup move-class="transition-transform duration-200">
          <div
            v-for="chat in group.chats"
            :key="chat.id"
            class="chat-row rounded-lg select-none"
            :class="dragged === chat.id && 'bg-accented ring-2 ring-primary'"
            @pointerdown="press($event, chat)"
            @pointermove="drag($event, chat)"
            @pointerup="release"
            @pointercancel="release"
            @touchmove="swallow"
            @contextmenu.prevent
          >
            <p v-if="questions && chat.status !== 'needs-you'" class="mt-2 px-3 text-sm text-muted">Zweig von {{ chat.title }}</p>
            <RowButton v-else :title="chat.title" plain @click="open(chat)">
              <span v-if="promptOf(chat)" class="waiting-question basis-full">{{ promptOf(chat) }}</span>
              <StateWord :word="statusWords[chat.status]" quiet />
              <span>{{ chat.age }}</span>
              <span v-if="folderOf(chat) !== 'Hauptordner'" class="inline-flex items-center gap-1"
                ><UIcon name="i-lucide-folder-git-2" class="size-4" />{{ folderOf(chat) }}</span
              >
              <span v-if="chat.pull && !s.is.noBacklog && !s.is.noGit">{{ pullName(pullOf(chat.pull)!) }}</span>
              <template v-if="s.is.canApprove" #beside>
                <div v-if="arranging && !questions" class="grid self-center" @pointerdown.stop>
                  <UButton
                    icon="i-lucide-chevron-up"
                    square
                    color="neutral"
                    variant="ghost"
                    aria-label="Nach oben"
                    :disabled="!canMove(chat, -1)"
                    @click="move(chat, -1)"
                  />
                  <UButton
                    icon="i-lucide-chevron-down"
                    square
                    color="neutral"
                    variant="ghost"
                    aria-label="Nach unten"
                    :disabled="!canMove(chat, 1)"
                    @click="move(chat, 1)"
                  />
                </div>
                <UDropdownMenu v-else :items="menu(chat)" portal="#phone">
                  <UButton
                    class="self-center"
                    :icon="chat.favorite ? 'i-lucide-star' : 'i-lucide-ellipsis'"
                    color="neutral"
                    variant="ghost"
                    square
                    :aria-label="`Aktionen für ${chat.title}`"
                    @pointerdown.stop
                  />
                </UDropdownMenu>
              </template>
            </RowButton>
            <div v-for="branch in branches(chat)" :key="branch.id" class="ml-5 border-l border-accented pl-1">
              <RowButton :title="branch.title" plain @click="open(branch)">
                <span v-if="promptOf(branch)" class="waiting-question basis-full">{{ promptOf(branch) }}</span>
                <StateWord :word="statusWords[branch.status]" quiet />
                <span>{{ branch.age }}</span>
                <span v-if="folderOf(branch) !== 'Hauptordner'" class="inline-flex items-center gap-1"
                  ><UIcon name="i-lucide-folder-git-2" class="size-4" />{{ folderOf(branch) }}</span
                >
                <span v-if="branch.pull && !s.is.noBacklog && !s.is.noGit">{{ pullName(pullOf(branch.pull)!) }}</span>
              </RowButton>
            </div>
          </div>
        </TransitionGroup>
      </section>
    </div>
  </ScreenBody>
  <BottomSheet :open="!!editing" title="Gruppe wählen" :description="editing?.title ?? ''" @update:open="editing = undefined">
    <div class="grid gap-2">
      <UButton v-for="group in savedGroups" :key="group" variant="outline" color="neutral" @click="changeGroup(group)">{{
        group
      }}</UButton>
      <UButton variant="ghost" color="neutral" @click="changeGroup('')">Ohne Gruppe</UButton>
      <NativeField
        v-model="groupName"
        label="Gruppenname"
        help="Der Chat und seine Zweige wechseln zusammen. Der Stern entfällt."
      />
      <UButton :disabled="!groupName.trim()" @click="changeGroup(groupName)">In Gruppe verschieben</UButton>
    </div>
  </BottomSheet>
  <MessageBox
    v-if="!linked && s.is.canStart && !s.first?.blank"
    select-target
    keep
    attach
    :place="'new-' + s.project"
    label="Neuer Chat"
    @send="s.is.offline ? say('Getrennt. Dein Text bleibt stehen.') : begin()"
  />
</template>
