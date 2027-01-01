<script setup lang="ts">
/** Was ein Chat getan hat und was ihn von selbst weckt, in Zahlen (remote-control/242). */
import { computed } from 'vue'
import { ChevronRight } from '@lucide/vue'
import type { RemoteActivity } from '../../../../../shared/remote/about'
import { useMessages } from '../../../composables/use-i18n'
import { useRemoteText } from '../../composables/use-remote-text'
import SheetFact from '../ui/SheetFact.vue'
import SheetGroup from '../ui/SheetGroup.vue'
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
  <SheetGroup :title="t.about.activity.title">
    <dl class="m-0 divide-y divide-default">
      <SheetFact v-for="{ name, value, parts, to } in rows" :key="name" :name="name" :value="value" :note="parts">
        <button v-if="leads(to)" type="button" class="way" :aria-label="`${name}: ${value}`" @click="$emit('show', to)">
          {{ value }}<ChevronRight :size="16" aria-hidden="true" />
        </button>
        <template v-else>{{ value ?? t.about.unknown }}</template>
      </SheetFact>
    </dl>
  </SheetGroup>
</template>

<style scoped>
/* Ein Ziel von 44 px, ohne die Zeile höher zu machen als nötig. */
.way {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  justify-content: flex-end;
  min-width: 88px;
  min-height: 44px;
  margin: -6px 0;
  padding: 0;
  color: inherit;
  font: inherit;
  background: none;
  border: 0;
}
</style>
