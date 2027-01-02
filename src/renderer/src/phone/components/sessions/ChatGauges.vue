<script setup lang="ts">
/** Wie voll der Kontext eines Chats und das Kontingent seines Kontos sind, und wie alt die Angabe ist. */
import { computed } from 'vue'
import type { RemoteContext, RemoteRow } from '../../../../../shared/remote'
import type { RemoteAbout } from '../../../../../shared/remote/about'
import { targets } from '../../../../../shared/provider-settings'
import { currentLocale, useMessages } from '../../../composables/use-i18n'
import { quotaPeriod } from '../../../settings/accounts'
import { formatWhen, fractionPercent } from '../../../util/format'
import { useRemoteText } from '../../composables/use-remote-text'
import SheetGroup from '../ui/SheetGroup.vue'
import SheetGauge from './SheetGauge.vue'
import { contextWords } from '../../sessions/context-words'
import { timeWord } from '../../sessions/facts'

const props = defineProps<{
  session: RemoteRow
  context: RemoteContext | undefined
  about: RemoteAbout | undefined
  loading: boolean
  failed: boolean
}>()
const t = useRemoteText()
const messages = useMessages()
const words = computed(() => messages.value.providerSettings.quotaPanel)
const windows = computed(() =>
  (props.about?.quota ?? []).map((one) => ({
    key: [one.group, one.minutes].join(),
    name: t.value.about.quotaOf([one.group, quotaPeriod(words.value, one.minutes)].filter(Boolean).join(' · ')),
    used: one.used,
    text: words.value.used(fractionPercent(one.used / 100) ?? ''),
    reset: one.resetsAt ? words.value.reset(timeWord(one.resetsAt)) : ''
  }))
)
/** Das älteste zählt: Jünger ist hier nichts. */
const reported = computed(() => {
  const quota = props.about?.quota ?? []
  if (!quota.length) return undefined
  const word = words.value.reported(formatWhen(Math.min(...quota.map((one) => one.reportedAt))))
  return [word, props.failed && t.value.about.stale].filter(Boolean).join(' · ')
})
const none = computed(() => {
  if (props.session.provider === targets.ollama.instanceId) return t.value.about.localQuota
  if (props.loading) return words.value.loading
  return props.failed ? t.value.notLoaded : t.value.about.noQuota
})
const limit = computed(() => {
  const reached = props.about?.limit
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
    high: props.context.level > 1,
    state: notes.join(' · ')
  }
})
</script>

<template>
  <SheetGroup :title="t.about.now">
    <SheetGauge
      v-if="fill"
      :name="t.about.context"
      :word="fill.percent"
      :used="fill.used"
      :high="fill.high"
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
  <small v-if="reported" class="mt-1.5 block text-xs text-muted">{{ reported }}</small>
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
