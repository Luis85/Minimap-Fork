<script setup lang="ts">
/**
 * Die Angaben zu einem Chat in drei Reitern (remote-control/221, 261): sein Stand mit Kontext und Kontingent, was er
 * bisher tat, und womit und wo er arbeitet. Ein Reiter ohne Inhalt fehlt.
 */
import { computed, nextTick, ref, useId, useTemplateRef, watch } from 'vue'
import type { RemoteContext, RemoteRow } from '../../../../../shared/remote'
import type { RemotePull } from '../../../../../shared/remote/pulls'
import type { ChatLink } from '../../../../../shared/sessions/chat-links'
import { useMessages } from '../../../composables/use-i18n'
import { useAbout } from '../../composables/use-about'
import { useRemoteText } from '../../composables/use-remote-text'
import { useReturnRow } from '../../composables/use-view-focus'
import SheetTabs from '../ui/SheetTabs.vue'
import type { DoingsPlace, FactsTab } from '../../sessions/doings'
import ChatDoings from './ChatDoings.vue'
import ChatGauges from './ChatGauges.vue'
import ChatLinks from './ChatLinks.vue'
import ChatPages from './ChatPages.vue'
import ChatWorkplace from './ChatWorkplace.vue'
import FactGroup from './FactGroup.vue'
import { factsOf } from '../../sessions/facts'

const props = defineProps<{
  session: RemoteRow
  status: RemoteRow['status']
  context: RemoteContext | undefined
  allowsAll: boolean
  /** Sein Pull Request, etwa „#12“. */
  pull: string | undefined
  /** Dieses Gerät darf Verknüpfungen lösen; `locked`: gerade nicht. */
  control: boolean
  locked: boolean
  /** `false`, wenn der Rechner es nicht annahm. */
  unlink: (link: ChatLink) => Promise<boolean>
  /** Aus seinen Änderungen kann jetzt ein Pull Request entstehen. */
  creatable: boolean
  subscriptions: number
  ways: readonly DoingsPlace[]
  first?: FactsTab | undefined
}>()
const emit = defineEmits<{ open: [pull: RemotePull]; create: []; show: [place: DoingsPlace] }>()
const t = useRemoteText()
const messages = useMessages()
const { about, loading, failed, refresh } = useAbout(
  props.session.id,
  () => props.status + (props.session.closed ? ' closed' : ''),
  () => !!props.session.closed
)
/** Der Branch kann inzwischen gewechselt haben: Es gilt, was der Rechner jetzt nennt. */
async function openWork(): Promise<void> {
  await refresh()
  const pull = about.value?.work?.pull
  if (pull) emit('open', pull)
}
const links = computed(() => about.value?.links ?? [])
async function release(link: ChatLink): Promise<boolean> {
  const done = await props.unlink(link)
  if (done) await refresh()
  return done
}
const facts = computed(() =>
  factsOf(
    {
      ...{ session: props.session, about: about.value, allowsAll: props.allowsAll },
      ...{ words: t.value.about, pullWord: t.value.linked.kinds['pull-request'] },
      // Als Arbeitsstand oder unter den Verknüpfungen steht er schon.
      pull: about.value?.work || links.value.some(({ kind }) => kind === 'pull-request') ? undefined : props.pull
    },
    messages.value
  )
)
/** Von einer Seite unter „Verlauf“ geht es dorthin zurück, sonst beginnt das Blatt mit dem Stand. */
const tab = ref<FactsTab>(props.first ?? (useReturnRow()?.startsWith('made ') ? 'history' : 'state'))
const past = computed(() => !!(facts.value.usage || about.value?.activity || about.value?.pages?.length))
const tabs = computed((): FactsTab[] => (past.value ? ['state', 'history', 'setup'] : ['state', 'setup']))
const panel = useId()
const place = useTemplateRef('place')
/** Jeder Reiter beginnt oben. */
watch(tab, async () => {
  await nextTick()
  const scroller = place.value?.closest('.content')
  if (scroller) scroller.scrollTop = 0
})
</script>

<template>
  <div class="sticky top-0 z-1 bg-elevated pb-3">
    <SheetTabs v-model="tab" :tabs="tabs" :words="t.about.tabs" :label="t.about.title" :panel="panel" />
  </div>
  <div :id="panel" ref="place" role="tabpanel" :aria-label="t.about.tabs[tab]">
    <template v-if="tab === 'state'">
      <ChatGauges :session="session" :context="context" :about="about" :loading="loading" :failed="failed" />
      <ChatWorkplace
        v-if="about?.work"
        :work="about.work"
        :creatable="creatable"
        @open="openWork"
        @create="$emit('create')"
      />
      <ChatLinks
        v-if="links.length"
        :links="links"
        :project="session.project"
        :control="control"
        :locked="locked"
        :release="release"
      />
    </template>
    <template v-else-if="tab === 'history'">
      <ChatPages v-if="about?.pages?.length" :pages="about.pages" />
      <ChatDoings
        v-if="about?.activity"
        :activity="about.activity"
        :subscriptions="subscriptions"
        :ways="ways"
        @show="$emit('show', $event)"
      />
      <FactGroup v-if="facts.usage" :title="t.about.usage" :facts="facts.usage" />
    </template>
    <FactGroup v-else :title="t.about.environment" :facts="facts.environment" />
  </div>
</template>
