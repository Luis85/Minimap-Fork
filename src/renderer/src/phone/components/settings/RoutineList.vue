<script setup lang="ts">
import { Clock, Plus } from '@lucide/vue'
import type { RoutineRow } from '../../../../../shared/remote/routines'
import { useRemoteText } from '../../composables/use-remote-text'
import RowButton from '../ui/RowButton.vue'
defineProps<{ rows: RoutineRow[] }>()
defineEmits<{ select: [id: string]; create: [] }>()
const t = useRemoteText()
function schedule({ config }: RoutineRow) {
  const name = t.value.routines.triggers[config.trigger]
  const mode = config.trigger === 'daily' ? name + ' ' + config.time : name
  return config.enabled || config.trigger === 'manual' ? mode : mode + ' · ' + t.value.routines.paused
}
</script>
<template>
  <p v-if="!rows.length" class="text-muted">{{ t.routines.empty }}</p>
  <RowButton
    v-for="item in rows"
    :key="item.id"
    :title="item.config.name"
    :icon="Clock"
    @click="$emit('select', item.id)"
  >
    <span>{{ schedule(item) }}</span>
    <span v-if="item.runs[0]">{{ t.routines.status[item.runs[0].status] }}</span>
  </RowButton>
  <RowButton :icon="Plus" :title="t.routines.create" plain @click="$emit('create')" />
</template>
