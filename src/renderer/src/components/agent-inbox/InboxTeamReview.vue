<script setup lang="ts">
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import type { InboxProfileWrite } from '../../../../shared/agent-inbox/profile-edit'
defineProps<{ prepared: InboxProfileWrite[] }>()
const t = useMessages()
const words = computed(() => t.value.inboxProfile)
</script>
<template>
  <section v-for="command in prepared" :key="command.id">
    <strong>{{ command.fields.name }} · @{{ command.id }}</strong>
    <p>
      {{ words.capabilities[command.fields.capabilityProfile] }} ·
      {{ t.inbox.involvement[command.fields.activation] }}
    </p>
    <p>{{ words.targets }} · {{ command.fields.allowedTargets.join(', ') || '–' }}</p>
    <span v-if="command.approval" class="warning">{{ words.rightsTitle }}</span>
  </section>
</template>
<style scoped>
section {
  padding: 10px 0;
  overflow-wrap: anywhere;
}
section + section {
  border-top: 1px solid var(--line);
}
.warning {
  color: var(--amber);
  margin-left: 8px;
}
</style>
