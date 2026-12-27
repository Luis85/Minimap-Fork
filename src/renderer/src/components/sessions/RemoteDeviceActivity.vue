<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, shallowRef, watch } from 'vue'
import { remoteText } from '../../../../shared/i18n/remote'
import RemoteDeviceHistory from './RemoteDeviceHistory.vue'
import { api } from '../../app/api'
import { useNow } from '../../composables/use-now'
import { currentLanguage, currentLocale } from '../../composables/use-i18n'

/** Eine Instanz je Geräteschlüssel. Die häufigen Bestandsabfragen des Dialogs lösen keine Journalabfragen aus. */
const props = defineProps<{ id: string; sharing: boolean }>()
const t = computed(() => remoteText(currentLanguage()))
const date = computed(() => new Intl.DateTimeFormat(currentLocale(), { dateStyle: 'medium', timeStyle: 'short' }))
type Activity = Extract<Awaited<ReturnType<typeof api.native.deviceActivity>>, { ok: true }>['value']
const activity = shallowRef<Activity | null>()

function lastTime(at?: number) {
  if (at !== undefined) return date.value.format(at)
  return activity.value?.unavailable ? t.value.activityUnavailable : t.value.never
}

let pending = false
let again = false

async function refresh() {
  if (pending) {
    again = true
    return
  }
  again = false
  pending = true
  try {
    const answer = await api.native.deviceActivity({ id: props.id })
    activity.value = 'ok' in answer ? answer.value : null
  } catch {
    activity.value = null
  } finally {
    pending = false
    if (again) void refresh()
  }
}

onMounted(refresh)
onBeforeUnmount(() => {
  again = false
})
watch(() => props.sharing, refresh)
const clock = useNow()
watch(
  () => Math.floor(clock.value / 60_000),
  () => {
    if (props.sharing) void refresh()
  }
)
</script>
<template>
  <template v-if="activity">
    <p v-if="activity.unavailable" role="alert">{{ t.activityWriteFailed }}</p>
    <dl v-if="!activity.unavailable || activity.seen !== undefined || activity.acted !== undefined">
      <dt>{{ t.lastSeen }}</dt>
      <dd>{{ lastTime(activity.seen) }}</dd>
      <dt>{{ t.lastAction }}</dt>
      <dd>{{ lastTime(activity.acted) }}</dd>
    </dl>
    <RemoteDeviceHistory v-if="activity.actions?.length" :id="id" :actions="activity.actions" />
  </template>
  <small v-else-if="activity === null">{{ t.activityUnavailable }}</small>
</template>
<style scoped>
dl {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 2px 8px;
  margin: 6px 0;
  font-size: var(--text-s);
}
dd {
  margin: 0;
  text-align: end;
  font-variant-numeric: tabular-nums;
}
small {
  display: block;
}
[role='alert'] {
  border-inline-start: 3px solid var(--red);
  padding-inline-start: 8px;
  font-weight: 600;
  margin: 6px 0;
}
</style>
