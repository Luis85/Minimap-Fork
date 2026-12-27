<script setup lang="ts">
import { computed } from 'vue'
import type { DeviceAction } from '../../../../shared/agent-api/devices'
import { remoteText } from '../../../../shared/i18n/remote'
import { currentLanguage, currentLocale } from '../../composables/use-i18n'

defineProps<{ id: string; actions: readonly DeviceAction[] }>()
const t = computed(() => remoteText(currentLanguage()))
const precise = computed(() => new Intl.DateTimeFormat(currentLocale(), { dateStyle: 'medium', timeStyle: 'medium' }))

function resultOf(result: string) {
  const words = t.value.activityResult
  if (result === 'ok' || result === 'expired') return words[result]
  return result === 'failed' || result === 'operation-failed' ? words.failed : words.denied
}
</script>
<template>
  <details>
    <summary>
      {{ t.recentActions }} ({{ actions.length }})<span class="visually-hidden">
        · {{ t.device }} {{ id.slice(0, 6) }}</span
      >
    </summary>
    <ol tabindex="0" :aria-label="t.recentActions">
      <li v-for="(action, index) in actions" :key="index">
        <header>
          <strong>{{ t.activityOperation[action.operation] }}</strong>
          <span>{{ resultOf(action.result) }}</span>
        </header>
        <time :datetime="new Date(action.at).toISOString()">{{ precise.format(action.at) }}</time>
        <span v-if="action.count"> · {{ t.activityCount(action.count) }}</span>
        <div v-if="action.session">{{ t.activitySession }} <code>{{ action.session }}</code></div>
        <div v-else>{{ action.multipleSessions ? t.multipleActivitySessions : t.noActivitySession }}</div>
      </li>
    </ol>
  </details>
</template>
<style scoped>
summary {
  cursor: pointer;
  padding-block: 4px;
}
ol {
  max-height: 18rem;
  overflow: auto;
  padding: 0;
  margin: 0;
  list-style: none;
  font-size: var(--text-s);
}
li {
  border-block-start: 1px solid var(--line);
  padding: 6px 0;
  overflow-wrap: anywhere;
}
header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 2px 8px;
  font-size: var(--text-m);
}
code {
  font: inherit;
  font-family: var(--mono);
  user-select: text;
}
</style>
