<script setup lang="ts">
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { type packageGroups, selectionState } from '../../workflow/work-package'
defineProps<{
  groups: ReturnType<typeof packageGroups>
  selected: Set<string>
  loading: boolean
  loadFailed: boolean
}>()
const emit = defineEmits<{ toggle: [items: readonly { path: string }[]] }>()
const t = useMessages()
const words = computed(() => t.value.workflow.features.workPackage)
</script>
<template>
  <p v-if="loading">{{ t.workflow.features.loading }}</p>
  <p v-else-if="loadFailed" role="alert">{{ words.loadFailed }}</p>
  <p v-else-if="!groups.length">{{ words.empty }}</p>
  <template v-else>
    <section v-for="group in groups" :key="group.features[0]?.epic" class="group">
      <label v-if="group.title">
        <input
          type="checkbox"
          v-bind="selectionState(group.tickets, selected)"
          @change="emit('toggle', group.tickets)"
        />
        <strong>{{ group.title }}</strong> ({{ group.tickets.length }})
      </label>
      <strong v-else>{{ words.loose }}</strong>
      <div v-for="feature in group.features" :key="feature.id" class="feature">
        <input
          type="checkbox"
          :aria-label="feature.title"
          v-bind="selectionState(feature.tickets, selected)"
          @change="emit('toggle', feature.tickets)"
        />
        <details>
          <summary>{{ feature.title }} ({{ feature.tickets.length }})</summary>
          <label v-for="ticket in feature.tickets" :key="ticket.path">
            <input type="checkbox" :checked="selected.has(ticket.path)" @change="emit('toggle', [ticket])" />
            <code>{{ ticket.number }}</code> {{ ticket.title }}
          </label>
        </details>
      </div>
    </section>
  </template>
</template>
<style scoped>
label,
.feature {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
p,
code {
  color: var(--muted);
}
.group {
  padding: 12px 0;
  border-bottom: 1px solid var(--line);
}
.feature {
  align-items: baseline;
  margin: 8px 0 0 24px;
}
details {
  flex: 1;
}
summary {
  cursor: pointer;
}
details label {
  margin: 8px 0 0 16px;
}
</style>
