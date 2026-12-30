<script setup lang="ts">
/** Die offenen Bitten der Agenten (checks/11), oben in der Inbox und bei den Workflows. Ohne Bitte steht hier nichts. */
import { computed, onMounted, shallowRef } from 'vue'
import { useFollowers } from '../../../composables/use-followers'
import { useMessages } from '../../../composables/use-i18n'
import { useWorkflowGrantRequestsStore } from '../../../stores/workflow-grant-requests'
import type { GrantRequest } from '../../../../../shared/workflows/grant-requests'
import GrantRequestDialog from './GrantRequestDialog.vue'

const store = useWorkflowGrantRequestsStore()
useFollowers([{ follow: () => store.follow() }])
// Eine geänderte Datei meldet sich nicht; ihre Bitte verfällt beim Nachsehen.
onMounted(() => void store.refresh())
const t = useMessages()
const l = computed(() => t.value.workflows.grants)
const opened = shallowRef<GrantRequest>()
</script>
<template>
  <ul v-if="store.items.length" class="requests" :aria-label="l.title">
    <li v-for="request in store.items" :key="request.id" :data-request="request.id">
      <div class="text">
        <strong>{{ request.name }}</strong>
        <span>{{ l.asks(request.askers.join(', ')) }}</span>
        <span>{{ request.reason }}</span>
      </div>
      <button type="button" class="button" :aria-label="l.reviewNamed(request.name)" @click="opened = request">
        {{ l.review }}
      </button>
    </li>
  </ul>
  <GrantRequestDialog v-if="opened" :key="opened.id" :request="opened" @close="opened = undefined" />
</template>
<style scoped>
.requests {
  flex: none;
  max-height: 40%;
  margin: 0;
  padding: 0;
  overflow: auto;
  list-style: none;
}
li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px var(--page-inline);
  font-size: var(--text-m);
  border-bottom: 1px solid var(--line);
}
.text {
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow-wrap: anywhere;
}
.text span {
  color: var(--muted);
}
.button {
  flex: none;
}
</style>
