<script setup lang="ts">
import { computed, useId } from 'vue'
import type { QuotaWindow } from '../../../../shared/provider-quota'
import { currentLocale, useMessages } from '../../composables/use-i18n'
import { useProviderQuota } from '../../composables/use-provider-quota'
import NativeProviderMark from '../sessions/NativeProviderMark.vue'

const { data, failed, pending, refresh } = useProviderQuota()
const messages = useMessages()
const words = computed(() => messages.value.providerSettings)
const t = computed(() => words.value.quotaPanel)
const id = useId()
function period(minutes: number) {
  if (minutes === 10080) return t.value.weekly
  return minutes % 60 ? t.value.minutes(minutes) : t.value.hours(minutes / 60)
}
function percent(item: QuotaWindow) {
  return new Intl.NumberFormat(currentLocale(), { style: 'percent', maximumFractionDigits: 1 }).format(item.used / 100)
}
function date(time: number) {
  return new Intl.DateTimeFormat(currentLocale(), {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  }).format(time)
}
const providers = computed(() =>
  data.value.map(({ instanceId, windows, source }) => {
    const names: Record<string, string> = {
      claude: words.value.claude,
      codex: words.value.codex,
      gemini: words.value.gemini,
      antigravity: t.value.antigravity
    }
    const name = Object.hasOwn(names, instanceId) ? names[instanceId] : instanceId
    const status = source === 'unavailable' ? t.value.unknown : t.value[source]
    const highest = failed.value ? undefined : [...windows].sort((a, b) => b.used - a.used)[0]
    const summary = highest
      ? [
          highest.group,
          period(highest.minutes),
          t.value.used(percent(highest)),
          t.value.reported(date(highest.reportedAt))
        ]
      : [failed.value ? t.value.failed : status]
    return {
      instanceId,
      name,
      windows,
      highest,
      status,
      source,
      label: [t.value.title, name, ...summary].filter(Boolean).join(' · ')
    }
  })
)
</script>
<template>
  <div v-if="providers.length || failed" class="indicators">
    <button
      v-for="p in providers"
      :key="p.instanceId"
      type="button"
      :popovertarget="id"
      :title="p.label"
      :aria-label="p.label"
      :class="{ warn: p.highest && p.highest.used >= 80 }"
      @click="refresh()"
    >
      <NativeProviderMark :provider="p.instanceId" /><span v-if="p.instanceId === 'antigravity'">{{ p.name }}</span
      >{{ p.highest ? percent(p.highest) : p.source === 'loading' ? '…' : '—' }}
    </button>
    <button v-if="!providers.length" type="button" :popovertarget="id" @click="refresh()">{{ t.title }} —</button>
    <section :id="id" popover="auto" :aria-label="t.title">
      <header>
        {{ t.title }}<i /><button type="button" :disabled="pending" @click="refresh(true)">{{ t.refresh }}</button>
      </header>
      <p v-if="failed" role="status">{{ t.failed }}</p>
      <template v-else>
        <article v-for="p in providers" :key="p.instanceId" :data-provider="p.instanceId">
          <strong
            ><NativeProviderMark :provider="p.instanceId" />{{ p.name
            }}<small v-if="p.windows.length">{{ p.status }}</small></strong
          >
          <p v-if="!p.windows.length">{{ p.status }}</p>
          <div
            v-for="item in p.windows"
            :key="[item.group, item.minutes].join('-')"
            class="window"
            :class="{ warn: item.used >= 80 }"
            :title="t.reported(date(item.reportedAt))"
          >
            <b v-if="item.group">{{ item.group }}</b>
            <div class="row">
              {{ period(item.minutes) }}<time>{{ item.resetsAt ? t.reset(date(item.resetsAt)) : '' }}</time
              ><b>{{ t.used(percent(item)) }}</b>
            </div>
            <div class="track"><div :style="{ width: item.used + '%' }" /></div>
            <small>{{ t.reported(date(item.reportedAt)) }}</small>
          </div>
        </article>
      </template>
    </section>
  </div>
</template>
<style scoped>
.indicators,
button,
header,
strong,
.row {
  display: flex;
  align-items: center;
  gap: 6px;
}
.indicators {
  flex: none;
  border-inline-start: 1px solid var(--line);
  padding-left: 6px;
  font-variant-numeric: tabular-nums;
}
button {
  color: inherit;
  font: inherit;
  border: 0;
  background: none;
  cursor: pointer;
  padding: 3px 5px;
  border-radius: var(--radius-s);
}
button:hover {
  background: var(--hover);
  color: var(--text);
}
section {
  position: fixed;
  inset: auto 12px 34px auto;
  margin: 0;
  width: min(380px, calc(100vw - 24px));
  max-height: calc(100vh - 54px);
  box-sizing: border-box;
  overflow: auto;
  background: var(--sidebar);
  color: var(--text);
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
  padding: 12px 16px 16px;
  font-size: var(--text-s);
  box-shadow: 0 6px 28px #0003;
}
header {
  color: var(--amber);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}
header i {
  flex: 1;
  background: var(--line);
  height: 1px;
}
header button,
time,
p,
small {
  color: var(--muted);
  font-weight: 400;
}
article {
  margin-top: 12px;
  --fill: var(--blue);
}
article[data-provider='claude'] {
  --fill: var(--file-orange);
}
article + article {
  padding-top: 12px;
  border-top: 1px solid var(--line);
}
strong {
  font-size: var(--text-m);
}
.window {
  margin-top: 10px;
}
.row {
  flex-wrap: wrap;
}
time {
  margin-left: auto;
}
b {
  font-weight: 500;
}
.warn b,
button.warn {
  color: var(--amber);
}
.track {
  margin: 5px 0 2px;
  background: var(--line);
  border-radius: 4px;
  overflow: hidden;
}
.track div {
  height: 5px;
  background: var(--fill);
  border-radius: inherit;
}
.warn .track div {
  background: var(--amber);
}
p {
  margin: 6px 0 0;
}
</style>
