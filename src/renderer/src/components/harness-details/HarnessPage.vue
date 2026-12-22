<script setup lang="ts">
import { computed, ref, shallowRef, useTemplateRef } from 'vue'
import { useHarnessMessages } from '../../composables/use-harness-messages'
import type { Turn } from '../../../../shared/harness/turns'
import { useInvestigation } from '../../composables/use-investigation'
import { usePageHeading } from '../../composables/use-page-heading'
import { useTurnLog } from '../../composables/use-turn-log'
import LogPreferences from './LogPreferences.vue'
import SessionPages from './SessionPages.vue'
import RunExplorer from './RunExplorer.vue'
import type { RunView } from '../../../../shared/harness/trace'
import { logLimit } from '../../../../shared/harness/turns'
import { maskText } from '../../../../shared/util/mask-secrets'
const props = defineProps<{ hidden?: boolean }>()
defineEmits<{ back: [] }>()
const messages = useHarnessMessages()
const c = computed(() => messages.value.harnessDetails)
usePageHeading(useTemplateRef<HTMLElement>('title'))
const { sessions, scope, through, page, terminal, log, detail, frozen, changed, failed, inspect, follow, reload } =
  useTurnLog(() => !!props.hidden)
const baseline = shallowRef<Turn>()
const rolling = ref(false)
useInvestigation().receive(
  'harnessDetails',
  () => !props.hidden,
  (id) => {
    panel.value = 'trace'
    rolling.value = true
    if (scope.value === id) follow()
    else scope.value = id
  }
)
const full = computed(() => !!scope.value && rolling.value)
const logTitle = computed(() => (scope.value ? c.value.sessionLog : c.value.log))
function latest() {
  rolling.value = false
  if (through.value) page()
}
const collapsed = ref(false)
const panel = ref<RunView>('trace')
const rows = computed(() => log.value?.rows.slice(0, rolling.value ? logLimit : 5) ?? [])
const current = computed(() => log.value?.rows.find((row) => row.key === detail.value?.key))
const missing = computed(() => frozen.value && !current.value)
const updateNotice = computed(() => {
  if (missing.value) return c.value.gone
  if (!frozen.value) return ''
  if (current.value?.revision !== detail.value?.revision) return c.value.updated
  return changed.value ? c.value.changed : ''
})
const hint = computed(() =>
  terminal.value ? c.value.terminal : rows.value.some((row) => row.at === null) ? c.value.legacy : ''
)
const limit = computed(() => (rolling.value && !scope.value ? (log.value?.more ? c.value.more : c.value.limit) : ''))
const mode = computed(() => (frozen.value ? c.value.pinned : through.value ? c.value.sessionLog : c.value.live))
const titleText = computed(() => (log.value ? c.value.empty : c.value.loading))
function label(id: string) {
  const name = sessions.value.find((item) => item.id === id)?.title
  return name ? maskText(name) : id
}
function date(at: number | null) {
  return at === null
    ? c.value.undated
    : new Date(at).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })
}
</script>
<template>
  <section class="harness" :class="{ collapsed }">
    <header>
      <button class="button small" @click="$emit('back')">{{ c.back }}</button>
      <h1 ref="title" tabindex="-1">{{ c.title }}</h1>
      <button class="button small collapse" :aria-expanded="!collapsed" @click="collapsed = !collapsed">
        {{ c.log }} · {{ rows.length }}
      </button>
      <LogPreferences :terminal="terminal" />
      <select v-model="scope" :aria-label="c.session">
        <option value="">{{ c.all }}</option>
        <option v-for="s in sessions" :key="s.id" :value="s.id">{{ label(s.id) }}</option>
      </select>
    </header>
    <div v-if="failed" role="alert">
      {{ c.error }} <button class="button small" @click="reload">{{ c.retry }}</button>
    </div>
    <div class="layout">
      <aside>
        <div class="tabs">
          <button :aria-pressed="!rolling" @click="latest">{{ c.latest }}</button>
          <button :aria-pressed="rolling" @click="rolling = true">{{ logTitle }}</button>
        </div>
        <SessionPages v-if="full" :rows="rows" :through="through" @page="page" />
        <p v-if="limit">{{ limit }}</p>
        <p v-if="hint">{{ hint }}</p>
        <p v-if="missing">{{ c.emptyLog }}</p>
        <div class="rows" :key="through">
          <button v-for="row in rows" :key="row.key" :aria-current="row.key === detail?.key" @click="inspect(row.key)">
            <span>{{ row.provider }} · {{ c.turn }} {{ row.ordinal }}</span>
            <strong>{{ label(row.session) }}</strong>
            <span :class="row.status">{{ c[row.status] }}</span> · {{ date(row.at) }}
          </button>
        </div>
      </aside>
      <main>
        <div v-if="detail" class="controls">
          <b>{{ mode }}</b>
          <span role="status">{{ updateNotice }}</span>
          <template v-if="frozen">
            <button class="button small" :disabled="missing" @click="reload">{{ c.refresh }}</button>
            <button class="button small" @click="follow">{{ c.follow }}</button>
          </template>
          <button v-else class="button small" @click="frozen = true">{{ c.pin }}</button>
        </div>
        <RunExplorer
          v-if="detail"
          :baseline="baseline"
          @baseline="baseline = $event"
          :rows="rows"
          v-model:panel="panel"
          :session="scope"
          :terminal="terminal"
          @inspect="inspect"
          :turn="detail"
          :frozen="frozen"
          :name="label(detail.session)"
          :date="date(detail.at)"
          @freeze="frozen = true"
        />
        <div v-else-if="!failed" class="empty">
          <h2>{{ titleText }}</h2>
          <p v-if="log">{{ c.guide }}</p>
        </div>
      </main>
    </div>
  </section>
</template>
<style scoped>
.harness {
  container-type: inline-size;
  height: 100%;
  display: flex;
  flex-direction: column;
  min-height: 0;
  color: var(--text);
  background: var(--surface);
  font-size: var(--text-s);
}
header,
.controls,
.tabs {
  display: flex;
  gap: 12px;
  align-items: center;
  flex-wrap: wrap;
}
header,
[role='alert'] {
  padding: 14px 20px;
  border-bottom: 1px solid var(--line);
}
h1 {
  font-size: 16px;
  margin: 0;
}
select {
  max-width: min(100%, 360px);
  margin-left: auto;
  background: var(--inset);
  color: var(--text);
  border: 1px solid var(--line);
  border-radius: 7px;
  padding: 7px;
}
.layout {
  display: grid;
  grid-template-columns: clamp(240px, 27%, 340px) minmax(0, 1fr);
  flex: 1;
  min-height: 0;
}
aside {
  display: flex;
  flex-direction: column;
  min-height: 0;
  border-right: 1px solid var(--line);
  background: var(--inset);
}
.tabs {
  padding: 14px;
  gap: 4px;
}
aside button {
  font: inherit;
  color: inherit;
  background: none;
  border: none;
  cursor: pointer;
}
.tabs button {
  flex: 1;
  padding: 8px;
  border-radius: 7px;
}
aside button:hover {
  background: var(--hover);
}
.tabs button[aria-pressed='true'],
.rows button[aria-current='true'] {
  background: var(--selected);
  color: var(--text);
}
.rows,
main {
  overflow: auto;
}
.rows button {
  display: block;
  width: 100%;
  text-align: left;
  padding: 14px 16px;
  border-top: 1px solid var(--line);
  border-left: 3px solid transparent;
  color: var(--muted);
  font-size: 12px;
}
.rows button[aria-current='true'] {
  border-left-color: var(--accent);
}
.rows strong {
  display: block;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin: 5px 0;
  color: var(--text);
  font-size: 14px;
}
p {
  color: var(--muted);
  margin: 0 16px 12px;
  line-height: 1.55;
}
.controls {
  margin-bottom: 20px;
}
.controls span {
  flex: 1;
  color: var(--muted);
}
.controls b,
.active {
  color: var(--accent);
}
.failed {
  color: var(--danger);
}
main {
  padding: clamp(16px, 3cqw, 42px);
}
.empty {
  padding: 12% 0;
  text-align: center;
}
.collapse {
  display: none;
}
@container (max-width:740px) {
  .collapse {
    display: block;
  }
  .collapsed aside {
    display: none;
  }
  .collapsed .layout {
    grid-template-rows: minmax(0, 1fr);
  }
  header {
    gap: 6px;
    padding: 8px 12px;
  }
  .controls {
    gap: 6px;
    margin-bottom: 8px;
  }
  .rows {
    scroll-snap-type: x proximity;
  }
  .rows button {
    scroll-snap-align: start;
  }
  main {
    padding: 10px 12px;
  }
  .layout {
    grid-template-columns: 100%;
    grid-template-rows: auto minmax(0, 1fr);
  }
  .rows {
    display: flex;
  }
  .rows button {
    width: 205px;
    flex: none;
    padding: 9px;
  }
  .tabs {
    padding: 6px;
  }
  aside {
    border-bottom: 1px solid var(--line);
  }
  select {
    margin-left: 0;
  }
}
</style>
