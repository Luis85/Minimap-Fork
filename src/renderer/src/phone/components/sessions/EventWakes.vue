<script setup lang="ts">
/** Was der Agent dieses Chats abonniert hat (remote-control/138) und seine Wiedervorlage (139): jedes einzeln oder alle beenden, die Erlaubnis nehmen. */
import UButton from '@nuxt/ui/components/Button.vue'
import { X } from '@lucide/vue'
import { computed, onMounted, useTemplateRef } from 'vue'
import type { RemoteView } from '../../../../../shared/remote'
import { eventLine } from '../../../../../shared/remote/event-line'
import { currentLanguage, currentLocale } from '../../../composables/use-i18n'
import { useRemoteText } from '../../composables/use-remote-text'

const props = defineProps<{ events: NonNullable<RemoteView['events']>; locked: boolean }>()
defineEmits<{ close: []; change: [change: 'allow' | 'forbid' | 'end', subscription?: string] }>()
const t = useRemoteText()
const rows = computed(() => {
  const time = new Intl.DateTimeFormat(currentLocale(), { dateStyle: 'short', timeStyle: 'short' })
  const { again, items } = props.events
  return [
    ...(again ? [{ id: again.id, line: again.reason, lasts: t.value.wake.again(time.format(again.at)) }] : []),
    ...items.map((item) => ({
      id: item.id,
      line: eventLine(item, currentLanguage()),
      lasts: [item.once && t.value.wake.once, t.value.wake.until(time.format(item.until))].filter(Boolean).join(' · ')
    }))
  ]
})
const group = useTemplateRef<HTMLElement>('group')
// Der Knopf, der hierher führte, ist fort; ohne das begänne die Tastatur wieder oben auf der Seite.
onMounted(() => group.value?.focus({ preventScroll: true }))
</script>

<template>
  <div ref="group" class="wakes" role="group" tabindex="-1" :aria-label="t.wake.events">
    <p v-if="events.halted" role="status">{{ t.wake.halted }} · {{ t.wake.reason[events.halted] }}</p>
    <p v-if="!rows.length" class="none">{{ t.wake.none }}</p>
    <ul v-else>
      <li v-for="row in rows" :key="row.id">
        <span class="what">{{ row.line }}<small>{{ row.lasts }}</small></span>
        <UButton
          color="neutral"
          variant="ghost"
          :aria-label="t.wake.end(row.line)"
          :disabled="locked"
          @click="$emit('change', 'end', row.id)"
        >
          <X :size="18" aria-hidden="true" />
        </UButton>
      </li>
    </ul>
    <div class="ways">
      <UButton color="neutral" variant="outline" @click="$emit('close')">{{ t.close }}</UButton>
      <UButton
        v-if="rows.length > 1"
        color="neutral"
        variant="outline"
        :disabled="locked"
        @click="$emit('change', 'end')"
      >
        {{ t.wake.endAll }}
      </UButton>
      <UButton
        color="neutral"
        variant="outline"
        :disabled="locked"
        @click="$emit('change', events.allowed ? 'forbid' : 'allow')"
      >
        {{ events.allowed ? t.wake.forbid : t.wake.allow }}
      </UButton>
    </div>
  </div>
</template>

<style scoped>
.wakes {
  padding: 0 16px;
}

ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

li {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 52px;
  padding: 6px 0;
  box-sizing: border-box;
  border-bottom: 1px solid var(--line);
}

.what {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}

small {
  display: block;
  color: var(--muted);
  font-size: var(--text-s);
}

li > button {
  flex: none;
  width: 44px;
  min-height: 44px;
}

.none {
  color: var(--muted);
}

.ways {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 12px;
}

.ways > button {
  flex: 1 1 auto;
}
</style>
