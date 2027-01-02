<script setup lang="ts">
/** Was den Chat weckte (remote-control/233), still wie ein Werkzeugaufruf; aufgeklappt jeder Anlass und der genaue Text an den Agenten. */
import { Bell } from '@lucide/vue'
import { computed, ref } from 'vue'
import { wokenLine } from '../../../../../shared/remote/event-line'
import type { WokenBy } from '../../../../../shared/sessions/woken-by'
import AppIcon from '../../../components/ui/AppIcon.vue'
import { currentLanguage } from '../../../composables/use-i18n'

const props = defineProps<{ woken: readonly WokenBy[]; text: string }>()
const line = computed(() => wokenLine(props.woken, currentLanguage()))
/** Der Text steht erst aufgeklappt im Dokument, wie die Aufrufe der Werkzeuge. */
const open = ref(false)
const onToggle = (event: Event): void => {
  open.value = (event.currentTarget as HTMLDetailsElement).open
}
</script>

<template>
  <details class="wake" @toggle="onToggle">
    <summary>
      <AppIcon name="right" /><Bell :size="14" aria-hidden="true" />
      <span class="title">{{ line.title }}</span>&#32;<span class="what">{{ line.what }}</span>
    </summary>
    <template v-if="open">
      <ul v-if="line.each.length > 1">
        <li v-for="(one, index) in line.each" :key="index">{{ one }}</li>
      </ul>
      <p class="text">{{ text }}</p>
    </template>
  </details>
</template>

<style scoped>
.wake {
  --mark: 22px;

  margin-top: 22px;
  color: var(--muted);
  font-size: var(--text-s);
}

/* Fingerbreit wie die Zeile der Werkzeuge. */
summary {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  overflow: hidden;
  white-space: nowrap;
  list-style: none;
  border-radius: var(--radius-s);
  cursor: pointer;
}

svg,
.ui-icon {
  flex: none;
}

.ui-icon {
  width: 14px;
  height: 14px;
}

[open] .ui-icon {
  transform: rotate(90deg);
}

.title {
  flex: none;
  font-weight: 600;
}

.what {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

ul,
.text {
  margin: 0 0 8px;
  padding: 0 0 0 var(--mark);
  overflow-wrap: anywhere;
}

ul {
  color: var(--text);
  list-style: none;
}

li {
  padding: 2px 0;
}

.text {
  white-space: pre-wrap;
}
</style>
