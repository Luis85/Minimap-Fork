<script setup lang="ts">
import { computed, ref } from 'vue'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import BottomSheet from '../frame/BottomSheet.vue'
import RowButton from '../ui/RowButton.vue'
import RoutineSheet from './RoutineSheet.vue'
const props = defineProps<{ initial: string }>()
defineEmits<{ close: [] }>()
const { projects } = usePhone()
const t = useRemoteText()
const projectId = ref(props.initial)
const selected = computed(() => projects.open.value.find((item) => item.id === projectId.value))
</script>
<template>
  <BottomSheet v-if="!selected" :title="t.routines.title" :note="t.project" @close="$emit('close')">
    <RowButton v-for="item in projects.open.value" :key="item.id" :title="item.name" @click="projectId = item.id" />
    <p v-if="!projects.open.value.length" role="status">{{ t.routines.problem.unavailable }}</p>
  </BottomSheet>
  <RoutineSheet v-else :key="selected.id" :project="selected.id" :name="selected.name" @close="$emit('close')" />
</template>
