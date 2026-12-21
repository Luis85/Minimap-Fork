<script setup lang="ts">
import { computed } from 'vue'
import { useSidebarActions } from '../../composables/use-sidebar-actions'
import { useMessages } from '../../composables/use-i18n'
import { useWorkPackagesStore } from '../../stores/work-packages'
defineProps<{ saved: boolean; title: string; target: string }>()
defineEmits<{ retry: [] }>()
const actions = useSidebarActions()
const packages = useWorkPackagesStore()
const t = useMessages()
const words = computed(() => t.value.workflow.features.workPackage)
</script>
<template>
  <p v-if="saved" role="status">
    {{ words.saved }} · {{ !target ? title : packages.targets.find((row) => row.id === target)?.title }}
    <button class="button" type="button" @click="actions.openWorkContext(packages.savedId)">{{ words.show }}</button>
  </p>
  <p v-else-if="packages.busy" role="status">{{ words.saving }}</p>
  <template v-else>
    <p role="alert">{{ packages.incomplete ? words.incomplete : words.failure }}</p>
    <code>{{ packages.incomplete || packages.pending?.checkout }}</code>
    <button v-if="!packages.incomplete" type="button" class="button" @click="$emit('retry')">{{ words.retry }}</button>
  </template>
</template>
<style scoped>
p,
code {
  color: var(--muted);
}
</style>
