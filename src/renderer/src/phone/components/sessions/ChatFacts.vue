<script setup lang="ts">
/** Kontingent und Kontext eines Chats, darunter Verbrauch, womit und wo er arbeitet (remote-control/221). */
import { computed } from 'vue'
import type { RemoteContext, RemoteRow } from '../../../../../shared/remote'
import type { RemotePull } from '../../../../../shared/remote/pulls'
import type { ChatLink } from '../../../../../shared/sessions/chat-links'
import { targets } from '../../../../../shared/provider-settings'
import { currentLocale, useMessages } from '../../../composables/use-i18n'
import { quotaPeriod } from '../../../settings/accounts'
import { formatWhen, fractionPercent } from '../../../util/format'
import { useAbout } from '../../composables/use-about'
import { useRemoteText } from '../../composables/use-remote-text'
import type { DoingsPlace } from '../../sessions/doings'
import ChatDoings from './ChatDoings.vue'
import ChatLinks from './ChatLinks.vue'
import ChatPages from './ChatPages.vue'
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
    name: [one.group, quotaPeriod(words.value, one.minutes)].filter(Boolean).join(' · '),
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
      ...{ words: t.value.about, pullWord: t.value.pulls.one },
      // Als Arbeitsstand oder unter den Verknüpfungen steht er schon.
      pull: about.value?.work || links.value.some(({ kind }) => kind === 'pull-request') ? undefined : props.pull
    },
    messages.value
  )
)
</script>

<template>
  <section>
    <h3>{{ t.about.quota }}</h3>
    <p v-if="limit" class="limit">{{ limit }}</p>
    <div v-for="one in windows" :key="one.key" class="gauge" :class="{ high: one.used >= 80 }">
      <span>{{ one.name }}</span><b>{{ one.text }}</b>
      <i class="track" aria-hidden="true"><i :style="{ width: `${one.used}%` }" /></i>
      <small v-if="one.reset">{{ one.reset }}</small>
    </div>
    <small v-if="reported">{{ [reported, failed && t.about.stale].filter(Boolean).join(' · ') }}</small>
    <p v-else role="status">{{ none }}</p>
  </section>
  <section>
    <h3>{{ t.about.context }}</h3>
    <div v-if="fill" class="gauge" :class="{ high: (context?.level ?? 0) > 1 }">
      <span>{{ fill.text }}</span><b>{{ fill.percent }}</b>
      <i class="track" aria-hidden="true"><i :style="{ width: `${fill.used}%` }" /></i>
      <small v-if="fill.state">{{ fill.state }}</small>
    </div>
    <p v-else>{{ t.about.unknown }}</p>
  </section>
  <ChatWorkplace
    v-if="about?.work"
    :work="about.work"
    :creatable="creatable"
    @open="openWork"
    @create="$emit('create')"
  />
  <ChatPages v-if="about?.pages?.length" :pages="about.pages" />
  <ChatLinks
    v-if="links.length"
    :links="links"
    :project="session.project"
    :control="control"
    :locked="locked"
    :release="release"
  />
  <section v-for="group in facts" :key="group.title">
    <h3>{{ group.title }}</h3>
    <dl>
      <div v-for="[name, value, note] in group.rows" :key="name">
        <dt>{{ name }}</dt>
        <dd>{{ value ?? t.about.unknown }}<small v-if="note">{{ note }}</small></dd>
      </div>
    </dl>
  </section>
  <ChatDoings
    v-if="about?.activity"
    :activity="about.activity"
    :subscriptions="subscriptions"
    :ways="ways"
    @show="$emit('show', $event)"
  />
</template>

<style scoped>
section {
  padding: 10px 0;
}

section + section {
  border-top: 1px solid var(--line);
}

h3 {
  margin: 0 0 4px;
  color: var(--muted);
  font-size: var(--text-s);
  font-weight: 500;
}

p,
dl,
dd {
  margin: 0;
}

p,
dt,
small {
  color: var(--muted);
}

p,
dl,
.gauge {
  font-size: var(--text-m);
}

small {
  font-size: var(--text-s);
}

.gauge {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 4px 12px;
  padding: 4px 0;
  font-variant-numeric: tabular-nums;
}

b {
  font-weight: 500;
}

.high b,
.limit {
  color: var(--amber);
}

.track {
  grid-column: 1 / -1;
  height: 5px;
  overflow: hidden;
  background: var(--line);
  border-radius: 4px;
}

.track > i {
  display: block;
  height: 100%;
  background: var(--blue);
  border-radius: inherit;
}

.high .track > i {
  background: var(--amber);
}

.gauge small {
  grid-column: 1 / -1;
}

dl > div {
  display: flex;
  gap: 16px;
  justify-content: space-between;
  padding: 4px 0;
}

dt {
  flex: none;
}

dd small {
  display: block;
}

dd {
  min-width: 0;
  text-align: right;
  overflow-wrap: anywhere;
}
</style>
