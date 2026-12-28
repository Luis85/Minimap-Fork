<script setup lang="ts">
/**
 * Alles, was sich mit einem Chat tun lässt (remote-control/260): sein Pull Request, umbenennen (204), die Mindmap (71),
 * wecken (124, 138, 139) und archivieren (67). Ein Eintrag öffnet sein Feld im selben Blatt; von dort führt „Abbrechen“ in
 * den Chat. Angaben zum Chat stehen in `ChatSheet.vue`.
 */
import { Archive, Bell, CalendarClock, FileClock, GitPullRequest, Network, Pencil } from '@lucide/vue'
import { computed, type Component } from 'vue'
import { MAX_NAME } from '../../../../../shared/contract/values'
import type { RemoteRow, RemoteView } from '../../../../../shared/remote'
import { useConnection } from '../../composables/use-connection'
import { useRemoteText } from '../../composables/use-remote-text'
import type { MenuStep } from '../../route'
import BottomSheet from '../frame/BottomSheet.vue'
import ConfirmDock from './ConfirmDock.vue'
import EventWakes from './EventWakes.vue'
import NameDock from './NameDock.vue'
import WakeDock from './WakeDock.vue'

const props = defineProps<{
  session: RemoteRow
  status: RemoteRow['status']
  view: RemoteView | undefined
  /** Sein Pull Request, etwa „#12“; fehlt, wo es keinen gibt. */
  pull: string | undefined
  /** So viele Zweige gehen mit ihm ins Archiv; fehlt, wo er sich von hier nicht archivieren lässt. */
  branches: number | undefined
  /** So viele andere Chats hat sein Gespräch; fehlt, wo es keine Mindmap gibt. */
  others: number | undefined
  /** Warum der Rechner die letzte Eingabe nicht annahm. */
  problem: string | undefined
  /** Je `false`, wenn der Rechner es nicht annahm. */
  rename: (name: string) => Promise<boolean>
  setWake: (on: { file: string; text: string } | undefined) => Promise<boolean>
  setDaily: (on: { time: string; text: string } | undefined) => Promise<boolean>
  setEvents: (change: 'allow' | 'forbid' | 'end', subscription?: string) => Promise<boolean>
  /** Eine Eingabe ist unterwegs oder die Verbindung fehlt. */
  locked: boolean
}>()
const emit = defineEmits<{ archive: []; pull: []; map: [] }>()
/** Die Liste oder das offene Feld; ohne ist es zu. */
const step = defineModel<MenuStep | undefined>({ required: true })
const t = useRemoteText()
const { online } = useConnection()
/** Ein nativer Chat eines offenen Projekts, den dieses Gerät ändern darf. */
const native = computed(() => !!props.view?.control && !props.view.closed && props.session.kind === 'native')

interface Entry {
  key: string
  title: string
  icon: Component
  /** Der Stand, etwa „08:00“. */
  state?: string | undefined
  /** Warum es gerade nicht geht. */
  refused?: string | undefined
  run: () => void
}
const lead = (to: MenuStep) => () => void (step.value = to)
const cut = computed(() => {
  if (!online.value) return t.value.menu.offline
  return props.locked ? t.value.menu.busy : undefined
})
const unfinished = computed(() => {
  if (props.status === 'running') return t.value.menu.running
  return props.status === 'needs-you' ? t.value.menu.asks : undefined
})
const wakes = computed((): Entry[] => {
  if (!native.value) return []
  const { menu } = t.value
  const { wake, daily, events } = props.view ?? {}
  const count = events?.items.length ?? 0
  const stateOf = (one: { halted?: unknown } | undefined, on: string | undefined): string =>
    one?.halted ? menu.halted : (on ?? menu.off)
  const { file, daily: time } = menu
  return [
    {
      key: 'wake',
      title: file,
      icon: FileClock,
      state: stateOf(wake, wake?.file.split('/').at(-1)),
      run: lead('wake')
    },
    { key: 'daily', title: time, icon: CalendarClock, state: stateOf(daily, daily?.time), run: lead('daily') },
    ...(events
      ? [
          {
            ...{ key: 'events', title: menu.events, icon: Bell, run: lead('events') },
            state: stateOf(events, count ? menu.subscriptions(count) : undefined)
          }
        ]
      : [])
  ]
})
const groups = computed((): { title?: string; entries: Entry[] }[] => {
  const { linked, rename, tree, menu } = t.value
  const refused = cut.value
  const { pull, others, branches } = props
  const chat: Entry[] = [
    ...(pull !== undefined
      ? [
          {
            key: 'pull',
            title: `${linked.kinds['pull-request']} ${pull}`.trim(),
            icon: GitPullRequest,
            run: () => emit('pull')
          }
        ]
      : []),
    ...(native.value ? [{ key: 'name', title: rename, icon: Pencil, refused, run: lead('name') }] : []),
    ...(others !== undefined ? [{ key: 'map', title: tree.open(others), icon: Network, run: () => emit('map') }] : [])
  ]
  const archive: Entry[] =
    branches === undefined
      ? []
      : [
          {
            ...{ key: 'archive', title: tree.archive(branches), icon: Archive, run: lead('archive') },
            refused: refused ?? unfinished.value
          }
        ]
  return [
    { title: menu.chat, entries: chat },
    { title: menu.wake, entries: wakes.value.map((entry) => ({ ...entry, refused })) },
    { entries: archive }
  ].filter(({ entries }) => entries.length)
})
const title = computed(() => {
  const { rename, wake, tree, menu } = t.value
  const titles: Record<MenuStep, string> = {
    ...{ list: menu.title, name: rename, archive: tree.archive(0) },
    ...{ wake: wake.title, daily: wake.daily, events: wake.events }
  }
  return titles[step.value ?? 'list']
})
const close = () => void (step.value = undefined)
/** Nahm der Rechner es nicht an, bleibt die Eingabe stehen; der Grund steht darüber. */
async function save(work: Promise<boolean>): Promise<void> {
  if (await work) close()
}
</script>

<template>
  <BottomSheet v-if="step" :title="title" @close="close">
    <p v-if="problem" class="m-0 px-4 py-1 text-error" role="alert">{{ problem }}</p>
    <div v-if="step === 'list'" class="px-4">
      <section
        v-for="group in groups"
        :key="group.entries[0]?.key"
        class="border-t border-default py-1 first:border-t-0"
        :aria-label="group.title"
      >
        <h3 v-if="group.title" class="m-0 pt-1 text-xs font-medium text-muted">{{ group.title }}</h3>
        <button
          v-for="entry in group.entries"
          :key="entry.key"
          type="button"
          data-slot="way"
          class="flex min-h-11 w-full cursor-pointer items-center gap-3 border-0 bg-transparent px-0 py-1 text-left text-[15px] text-default aria-disabled:cursor-default"
          :aria-disabled="entry.refused ? true : undefined"
          @click="entry.refused || entry.run()"
        >
          <component :is="entry.icon" class="size-5 flex-none text-muted" aria-hidden="true" />
          <span class="min-w-0 flex-1" :class="{ 'text-muted': entry.refused }">
            <span data-slot="way-title" class="wrap-anywhere">{{ entry.title }}</span>
            <small v-if="entry.refused" class="block text-xs">{{ entry.refused }}</small>
          </span>
          <span v-if="entry.state" class="max-w-[45%] truncate text-sm text-muted tabular-nums">{{ entry.state }}</span>
        </button>
      </section>
    </div>
    <ConfirmDock
      v-else-if="step === 'archive' && branches !== undefined"
      :question="`${t.tree.archive(branches)}?`"
      :action="t.tree.archive(0)"
      :locked="!!(cut ?? unfinished)"
      @cancel="close"
      @confirm="$emit('archive')"
    />
    <NameDock
      v-else-if="step === 'name'"
      :title="t.rename"
      :label="t.chatName"
      :name="session.title"
      :limit="MAX_NAME"
      :underway="locked"
      @close="close"
      @save="save(props.rename($event))"
    />
    <WakeDock
      v-else-if="step === 'wake'"
      by="file"
      :title="title"
      :wake="view?.wake && { ...view.wake, when: view.wake.file }"
      :locked="locked"
      @close="close"
      @set="save(props.setWake($event && { file: $event.when, text: $event.text }))"
    />
    <WakeDock
      v-else-if="step === 'daily'"
      by="time"
      :title="title"
      :wake="view?.daily && { ...view.daily, when: view.daily.time }"
      :locked="locked"
      @close="close"
      @set="save(props.setDaily($event && { time: $event.when, text: $event.text }))"
    />
    <EventWakes
      v-else-if="step === 'events' && view?.events"
      :events="view.events"
      :locked="locked"
      @close="close"
      @change="(change, subscription) => void props.setEvents(change, subscription)"
    />
  </BottomSheet>
</template>
