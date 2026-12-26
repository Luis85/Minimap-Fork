<script setup lang="ts">
/**
 * Die Chats eines Projekts (C1). Jedes Gespräch behält seinen Platz (remote-control/210): Man zieht es nach langem
 * Druck oder verschiebt es über sein Menü. Zweige stehen unter ihrem Ursprung und gehen mit.
 */
import { computed, ref } from 'vue'
import type { Chat } from '../data'
import GroupTitle from '../parts/GroupTitle.vue'
import MessageBox from '../parts/MessageBox.vue'
import RowButton from '../parts/RowButton.vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import StateWord from '../parts/StateWord.vue'
import { statusWords } from '../parts/words'
import { chatOf, go, inProject, projectName, pullName, pullOf, s, say } from '../store'

const filter = ref('all')
const shown = computed(() => s.chats.filter((chat) => inProject(chat) && (s.project !== 'all' || filter.value === 'all' || chat.project === filter.value)))
/** Der oberste Chat eines Gesprächs; Pull Requests dazwischen werden übersprungen. */
function rootOf(chat: Chat): Chat {
  let next = chat
  while (next.parent) {
    const up = chatOf(next.parent) ?? chatOf(pullOf(next.parent)?.parent)
    if (!up || up === next) break
    next = up
  }
  return next
}
const roots = computed(() => shown.value.filter((chat) => rootOf(chat) === chat))
const groups = computed(() => {
  const named = [...new Set(roots.value.flatMap(({ favorite, group }) => (!favorite && group ? [group] : [])))]
  return [
    { title: 'Favoriten', chats: roots.value.filter((chat) => chat.favorite) },
    ...named.map((title) => ({ title, chats: roots.value.filter((chat) => !chat.favorite && chat.group === title) })),
    { title: 'Chats', chats: roots.value.filter((chat) => !chat.favorite && !chat.group) }
  ].filter(({ chats }) => chats.length)
})
const branches = (root: Chat) => shown.value.filter((chat) => chat !== root && rootOf(chat) === root)

/** Tauscht den Platz mit dem Nachbarn derselben Gruppe. */
function move(chat: Chat, by: -1 | 1) {
  const mates = groups.value.find(({ chats }) => chats.includes(chat))?.chats ?? []
  const other = mates[mates.indexOf(chat) + by]
  if (!other) return
  const [one, two] = [s.chats.indexOf(chat), s.chats.indexOf(other)]
  s.chats[one] = other
  s.chats[two] = chat
}
const menu = (chat: Chat) => [
  { label: chat.favorite ? 'Kein Favorit mehr' : 'Favorit', icon: 'i-lucide-star', onSelect: () => (chat.favorite = !chat.favorite) },
  { label: 'Nach oben', icon: 'i-lucide-chevron-up', onSelect: () => move(chat, -1) },
  { label: 'Nach unten', icon: 'i-lucide-chevron-down', onSelect: () => move(chat, 1) }
]

const dragged = ref<string>()
let hold: ReturnType<typeof setTimeout> | undefined
let from = 0
function press(event: PointerEvent, chat: Chat) {
  from = event.clientY
  const row = event.currentTarget as HTMLElement
  hold = setTimeout(() => {
    dragged.value = chat.id
    row.setPointerCapture(event.pointerId)
  }, 380)
}
function drag(event: PointerEvent, chat: Chat) {
  if (!dragged.value) {
    if (Math.abs(event.clientY - from) > 8) clearTimeout(hold)
    return
  }
  const way = event.clientY - from
  if (Math.abs(way) < 52) return
  move(chat, way < 0 ? -1 : 1)
  from = event.clientY
}
function release() {
  clearTimeout(hold)
  setTimeout(() => (dragged.value = undefined))
}
function open(chat: Chat) {
  if (dragged.value) return
  go('C3', chat.id)
}
function begin(text: string) {
  s.drafts['new'] = text
  go('C4')
}
const swallow = (event: TouchEvent) => dragged.value && event.cancelable && event.preventDefault()
</script>

<template>
  <ScreenTop :title="projectName(s.project)" root>Chats
    <template #end>
      <UButton icon="i-lucide-workflow" color="neutral" variant="ghost" @click="go('C2')">Karte</UButton>
    </template>
  </ScreenTop>
  <ScreenBody>
    <div v-if="s.project === 'all'" class="px-3 pt-3">
      <USelect v-model="filter" portal="#phone" aria-label="Projekt filtern" :items="[{ label: 'Alle Projekte', value: 'all' }, ...s.projects.filter((one) => one.open).map((one) => ({ label: one.name, value: one.id }))]" />
    </div>
    <UEmpty v-if="!shown.length" class="mt-8" icon="i-lucide-message-circle" title="Noch keine Chats" :description="s.is.canStart ? 'Schreib unten, was entstehen soll. Die erste Nachricht beginnt einen Chat.' : 'Dieses Handy darf keine Chats beginnen. Erlaube am Rechner „Sessions starten“.'" variant="naked" />
    <div class="px-2 pb-4">
      <section v-for="group in groups" :key="group.title">
        <GroupTitle>{{ group.title }}</GroupTitle>
        <TransitionGroup move-class="transition-transform duration-200">
          <div
            v-for="chat in group.chats"
            :key="chat.id"
            class="rounded-lg select-none"
            :class="dragged === chat.id && 'bg-accented ring-2 ring-primary'"
            @pointerdown="press($event, chat)"
            @pointermove="drag($event, chat)"
            @pointerup="release"
            @pointercancel="release"
            @touchmove="swallow"
            @contextmenu.prevent
          >
            <RowButton :title="chat.title" plain @click="open(chat)">
              <StateWord :word="statusWords[chat.status]" quiet />
              <span>{{ chat.age }}</span>
              <span v-if="chat.pull">{{ pullName(pullOf(chat.pull)!) }}</span>
              <span v-if="s.project === 'all'">{{ projectName(chat.project) }}</span>
              <span v-if="chat.request && s.is.canApprove" class="line-clamp-1 basis-full text-default">{{ chat.request.command ?? chat.request.text }}</span>
              <template #beside>
                <UDropdownMenu :items="menu(chat)" portal="#phone">
                  <UButton class="self-center" :icon="chat.favorite ? 'i-lucide-star' : 'i-lucide-ellipsis'" color="neutral" variant="ghost" square :aria-label="`Aktionen für ${chat.title}`" @pointerdown.stop />
                </UDropdownMenu>
              </template>
            </RowButton>
            <div v-for="branch in branches(chat)" :key="branch.id" class="ml-5 border-l-2 border-accented pl-1">
              <RowButton :title="branch.title" plain @click="open(branch)">
                <StateWord :word="statusWords[branch.status]" quiet />
                <span>{{ branch.age }}</span>
                <span v-if="branch.pull">{{ pullName(pullOf(branch.pull)!) }}</span>
                <span v-if="branch.request && s.is.canApprove" class="line-clamp-1 basis-full text-default">{{ branch.request.command ?? branch.request.text }}</span>
              </RowButton>
            </div>
          </div>
        </TransitionGroup>
      </section>
    </div>
  </ScreenBody>
  <MessageBox v-if="s.is.canStart" place="list" label="Neuer Chat: Was soll entstehen?" @send="s.is.offline ? say('Getrennt. Dein Text bleibt stehen.') : begin($event)" />
</template>
