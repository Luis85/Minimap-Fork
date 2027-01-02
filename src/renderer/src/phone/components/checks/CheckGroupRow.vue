<script setup lang="ts">
/** Eine offene Gruppe in der Liste (checks/25); ohne das Recht, sie zu ändern, nur zum Lesen. */
import { Group } from '@lucide/vue'
import { computed } from 'vue'
import type { OpenGroupRow } from '../../../../../shared/pr-checks'
import { useRemoteText } from '../../composables/use-remote-text'
import RowButton from '../ui/RowButton.vue'

const props = defineProps<{ group: OpenGroupRow; fixed: boolean; locked: boolean }>()
defineEmits<{ change: [] }>()
const t = useRemoteText()
const facts = computed(() => {
  const { row, must } = t.value.checks.groups
  return props.group.required ? `${row} · ${must}` : row
})
</script>

<template>
  <p v-if="fixed" class="m-0 px-3 py-3">{{ group.title }}<small class="block text-muted">{{ facts }}</small></p>
  <RowButton v-else :title="group.title" :icon="Group" :disabled="locked" @click="$emit('change')">{{
    facts
  }}</RowButton>
</template>
