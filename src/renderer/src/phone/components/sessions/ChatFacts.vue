<script setup lang="ts">
/**
 * Die Angaben zu einem Chat in drei Reitern (remote-control/221, 261): sein Stand mit Kontext und Kontingent, was er
 * bisher tat, und womit und wo er arbeitet. Ein Reiter ohne Inhalt fehlt.
 */
import { computed, nextTick, ref, useId, useTemplateRef, watch } from 'vue'
import type { RemoteContext, RemoteRow } from '../../../../../shared/remote'
import type { RemotePull } from '../../../../../shared/remote/pulls'
import type { ChatLink } from '../../../../../shared/sessions/chat-links'
import { targets } from '../../../../../shared/provider-settings'
import { currentLocale, useMessages } from '../../../composables/use-i18n'
import { quotaPeriod } from '../../../settings/accounts'
import { formatWhen, fractionPercent } from '../../../util/format'
import { useAbout } from '../../composables/use-about'
import { useRemoteText } from '../../composables/use-remote-text'
import { useReturnRow } from '../../composables/use-view-focus'
import SheetFact from '../ui/SheetFact.vue'
import SheetGroup from '../ui/SheetGroup.vue'
import SheetTabs from '../ui/SheetTabs.vue'
import type { DoingsPlace, FactsTab } from '../../sessions/doings'
import ChatDoings from './ChatDoings.vue'
import ChatLinks from './ChatLinks.vue'
import ChatPages from './ChatPages.vue'
import SheetGauge from './SheetGauge.vue'
import ChatWorkplace from './ChatWorkplace.vue'
import { contextWords } from '../../sessions/context-words'
import { factsOf, timeWord } from '../../sessions/facts'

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
const words = computed(() => messages.value.providerSettings.quotaPanel)
const windows = computed(() =>
  (about.value?.quota ?? []).map((one) => ({
    key: [one.group, one.minutes].join(),
    name: t.value.about.quotaOf([one.group, quotaPeriod(words.value, one.minutes)].filter(Boolean).join(' · ')),
    used: one.used,
    text: words.value.used(fractionPercent(one.used / 100) ?? ''),
    reset: one.resetsAt ? words.value.reset(timeWord(one.resetsAt)) : ''
  }))
)
/** Das älteste zählt: Jünger ist hier nichts. */
const reported = computed(() => {
  const quota = about.value?.quota ?? []
  return quota.length ? words.value.reported(formatWhen(Math.min(...quota.map((one) => one.reportedAt)))) : undefined
})
const none = computed(() => {
  if (props.session.provider === targets.ollama.instanceId) return t.value.about.localQuota
  if (loading.value) return words.value.loading
  return failed.value ? t.value.notLoaded : t.value.about.noQuota
})
const limit = computed(() => {
  const reached = about.value?.limit
  if (!reached) return undefined
  return reached.until ? t.value.about.limitUntil(timeWord(reached.until)) : t.value.about.limit
})
const fill = computed(() => {
  if (!props.context) return undefined
  const number = new Intl.NumberFormat(currentLocale())
  const { used, limit: most, fraction } = props.context
  const { states } = messages.value.nativeOptions.measure
  const { spoken, notes } = contextWords(props.context, { about: t.value.about, states })
  return {
    used: Math.min(100, fraction * 100),
    percent: spoken,
    text: t.value.about.ofTokens(number.format(used), number.format(most)),
    state: notes.join(' · ')
  }
})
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
      <SheetGroup :title="t.about.now">
        <SheetGauge
          v-if="fill"
          :name="t.about.context"
          :word="fill.percent"
          :used="fill.used"
          :high="(context?.level ?? 0) > 1"
          :notes="[fill.text, fill.state]"
        />
        <p v-else class="line">{{ t.about.context }}: {{ t.about.unknown }}</p>
        <SheetGauge
          v-for="one in windows"
          :key="one.key"
          :name="one.name"
          :word="one.text"
          :used="one.used"
          :high="one.used >= 80"
          :notes="[one.reset]"
        />
        <p v-if="limit" class="line limit">{{ limit }}</p>
        <p v-if="!reported" class="line" role="status">{{ none }}</p>
      </SheetGroup>
      <small v-if="reported" class="mt-1.5 block text-xs text-muted">{{
        [reported, failed && t.about.stale].filter(Boolean).join(' · ')
      }}</small>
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
      <SheetGroup v-if="facts.usage" :title="t.about.usage">
        <dl class="m-0 divide-y divide-default">
          <SheetFact v-for="[name, value, note] in facts.usage" :key="name" :name="name" :value="value" :note="note" />
        </dl>
      </SheetGroup>
    </template>
    <SheetGroup v-else :title="t.about.environment">
      <dl class="m-0 divide-y divide-default">
        <SheetFact v-for="[name, value] in facts.environment" :key="name" :name="name" :value="value" />
      </dl>
    </SheetGroup>
  </div>
</template>

<style scoped>
.line {
  margin: 0;
  padding: 12px 0;
  color: var(--muted);
  font-size: var(--text-m);
}

.limit {
  color: var(--amber);
}
</style>
