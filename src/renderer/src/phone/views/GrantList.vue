<script setup lang="ts">
/** Die Bitten um eine Freigabe über der Liste der Sessions (checks/11). */
import { computed } from 'vue'
import type { RemoteGrant } from '../../../../shared/remote/grants'
import { useMessages } from '../../composables/use-i18n'

defineProps<{ items: readonly RemoteGrant[]; selected: string | undefined }>()
defineEmits<{ open: [grant: RemoteGrant] }>()
const t = useMessages()
const l = computed(() => t.value.workflows.grants)
</script>

<template>
  <section class="grants">
    <h2>{{ l.title }}</h2>
    <ul class="rows">
      <li v-for="grant in items" :key="grant.request.id">
        <button
          type="button"
          class="grant"
          :data-row="grant.request.id"
          :aria-current="selected === grant.request.id || undefined"
          @click="$emit('open', grant)"
        >
          <strong>{{ grant.request.name }}</strong>
          <span>{{ l.asks(grant.request.askers.join(', ')) }} · {{ grant.project }}</span>
        </button>
      </li>
    </ul>
  </section>
</template>

<style scoped>
h2 {
  margin: 0;
  color: var(--amber);
  font-size: var(--text-m);
}

.grant {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  width: 100%;
  min-height: 48px;
  padding: 8px 0;
  color: inherit;
  font: inherit;
  text-align: left;
  overflow-wrap: anywhere;
  background: transparent;
  border: 0;
  border-top: 1px solid var(--line);
  cursor: pointer;
}

.grant[aria-current] strong {
  color: var(--accent);
}

span {
  color: var(--muted);
  font-size: var(--text-m);
}
</style>
