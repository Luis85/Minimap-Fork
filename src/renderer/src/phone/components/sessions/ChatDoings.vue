<script setup lang="ts">
/** Was ein Chat getan hat und was ihn von selbst weckt, in Zahlen (remote-control/242). */
import { computed } from 'vue'
import { ChevronRight } from '@lucide/vue'
import type { RemoteActivity } from '../../../../../shared/remote/about'
import { useMessages } from '../../../composables/use-i18n'
import { useRemoteText } from '../../composables/use-remote-text'
import { doingRows, type DoingsPlace } from '../../sessions/doings'

const props = defineProps<{
  activity: RemoteActivity
  /** Was sein Agent abonniert hat. */
  subscriptions: number
  /** Wohin von hier ein Weg führt. */
  ways: readonly DoingsPlace[]
}>()
defineEmits<{ show: [place: DoingsPlace] }>()
const t = useRemoteText()
const messages = useMessages()
const rows = computed(() =>
  doingRows(props.activity, props.subscriptions, { words: t.value.about, tools: messages.value.nativeChat.tool })
)
const leads = (to: DoingsPlace | undefined): to is DoingsPlace => !!to && props.ways.includes(to)
</script>

<template>
  <section>
    <h3>{{ t.about.activity.title }}</h3>
    <dl>
      <div v-for="{ name, value, parts, to } in rows" :key="name" :class="{ leads: leads(to) }">
        <dt>{{ name }}</dt>
        <dd>
          <button
            v-if="leads(to)"
            type="button"
            class="way"
            :aria-label="`${name}: ${value}`"
            @click="$emit('show', to)"
          >
            {{ value }}<ChevronRight :size="16" aria-hidden="true" />
          </button>
          <template v-else>{{ value ?? t.about.unknown }}</template>
          <small v-if="parts">{{ parts }}</small>
        </dd>
      </div>
    </dl>
  </section>
</template>

<style scoped>
section {
  padding: 10px 0;
  border-top: 1px solid var(--line);
}

h3 {
  margin: 0 0 4px;
  color: var(--muted);
  font-size: var(--text-s);
  font-weight: 500;
}

dl,
dd {
  margin: 0;
}

dl {
  font-size: var(--text-m);
}

dl > div {
  display: flex;
  gap: 16px;
  justify-content: space-between;
  padding: 4px 0;
}

dl > .leads {
  align-items: center;
}

dt,
small {
  color: var(--muted);
}

dd {
  min-width: 0;
  font-variant-numeric: tabular-nums;
  text-align: right;
}

small {
  display: block;
  font-size: var(--text-s);
}

/* Ein Ziel von 44 px, ohne die Zeile höher zu machen als nötig. */
.way {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  justify-content: flex-end;
  min-width: 88px;
  min-height: 44px;
  margin: -8px 0;
  padding: 0;
  color: inherit;
  font: inherit;
  background: none;
  border: 0;
}
</style>
