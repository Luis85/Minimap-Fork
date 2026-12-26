<script setup lang="ts">
import WorkPackagePr from './WorkPackagePr.vue'
import { computed } from 'vue'
import { useSidebarActions } from '../../composables/use-sidebar-actions'
import { usePrMessages } from '../../composables/use-pr-messages'
import { notCreatedText } from '../../pull-requests/damage'
import { useWorkPackagesStore } from '../../stores/work-packages'
defineProps<{ saved: boolean; title: string; target: string }>()
defineEmits<{ retry: [] }>()
const actions = useSidebarActions()
const packages = useWorkPackagesStore()
const t = usePrMessages()
const words = computed(() => t.value.workflow.features.workPackage)
const failure = computed(() => {
  if (packages.incomplete) return words.value.incomplete
  if (!packages.draftFailed) return words.value.failure
  const { draftDamage: damage } = packages
  return damage ? notCreatedText(damage, t.value.pullRequests.damage) : words.value.prFailure
})
</script>
<template>
  <p v-if="saved" role="status">
    {{ words.saved }} · {{ !target ? title : packages.targets.find((row) => row.id === target)?.title }}
    <button class="button" type="button" @click="actions.openWorkContext(packages.savedId)">{{ words.show }}</button>
  </p>
  <p v-else-if="packages.busy" role="status">{{ words.saving }}</p>
  <template v-else>
    <p role="alert">{{ failure }}</p>
    <code>{{ packages.incomplete || packages.pending?.checkout }}</code>
    <button v-if="!packages.incomplete" type="button" class="button" @click="$emit('retry')">{{ words.retry }}</button>
  </template>
  <WorkPackagePr v-if="saved && packages.savedPr" :pr="packages.savedPr" />
</template>
<style scoped>
p,
code {
  color: var(--muted);
}
</style>
