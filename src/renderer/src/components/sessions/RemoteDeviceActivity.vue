<script setup lang="ts">
import { computed, onMounted, shallowRef, watch } from 'vue'
import { remoteText } from '../../../../shared/i18n/remote'
import { api } from '../../app/api'
import { useNow } from '../../composables/use-now'
import { currentLanguage, currentLocale } from '../../composables/use-i18n'

/** Eine Instanz je Geräteschlüssel. Die häufigen Bestandsabfragen des Dialogs lösen keine Journalabfragen aus. */
const props = defineProps<{ id: string; sharing: boolean }>()
const t = computed(() => remoteText(currentLanguage()))
const date = computed(() => new Intl.DateTimeFormat(currentLocale(), { dateStyle: 'medium', timeStyle: 'short' }))
const activity = shallowRef<{ seen?: number | undefined; acted?: number | undefined } | null>()
let pending = false

async function refresh() {
  if (pending) return
  pending = true
  try {
    const answer = await api.native.deviceActivity({ id: props.id })
    activity.value = 'ok' in answer ? answer.value : null
  } catch {
    activity.value = null
  } finally {
    pending = false
  }
}

onMounted(refresh)
const clock = useNow()
watch(
  () => Math.floor(clock.value / 60_000),
  () => {
    if (props.sharing) void refresh()
  }
)
</script>
<template>
  <dl v-if="activity">
    <dt>{{ t.lastSeen }}</dt>
    <dd>{{ activity.seen === undefined ? t.never : date.format(activity.seen) }}</dd>
    <dt>{{ t.lastAction }}</dt>
    <dd>{{ activity.acted === undefined ? t.never : date.format(activity.acted) }}</dd>
  </dl>
  <small v-else-if="activity === null">{{ t.activityUnavailable }}</small>
</template>
<style scoped>
dl {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 2px 8px;
  margin: 6px 0;
  font-size: smaller;
}
dd {
  margin: 0;
  text-align: end;
}
small {
  display: block;
}
</style>
