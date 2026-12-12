<script setup lang="ts">
import { computed } from 'vue'
import { sessionStatuses } from '../../../../shared/session'
import { useSessionFilters } from '../../stores/session-filters'
import { useSessionsStore } from '../../stores/sessions'
import { useShellsStore } from '../../stores/shells'
import { useMessages } from '../../composables/use-i18n'
import { providerOf, providerName } from '../../sessions/session-identity'

defineProps<{ grouping?: boolean }>()
const filters = useSessionFilters()
const sessions = useSessionsStore()
const shells = useShellsStore()
const t = useMessages()
const words = computed(() => t.value.providerSettings)
const providers = computed(
  () =>
    new Set([
      ...(sessions.sessions ?? []).map(providerOf),
      ...shells.shells.flatMap((row) => (row.agent ? [row.agent] : []))
    ])
)
const accounts = computed(
  () => new Set((sessions.sessions ?? []).flatMap((row) => (row.accountNumber ? [row.accountNumber] : [])))
)
</script>
<template>
  <details class="session-filters">
    <summary>{{ filters.active ? words.filtered : words.filters }}</summary>
    <div class="filter-options">
      <label
        >{{ words.provider
        }}<select v-model="filters.selection.provider">
          <option value="">{{ words.all }}</option>
          <option v-for="id in providers" :key="id" :value="id">{{ providerName(id, words) }}</option>
        </select></label
      >
      <label
        >{{ words.kind
        }}<select v-model="filters.selection.kind">
          <option value="">{{ words.all }}</option>
          <option value="terminal">{{ words.terminal }}</option>
          <option value="native">{{ words.native }}</option>
        </select></label
      >
      <label v-if="accounts.size || filters.selection.account"
        >{{ words.account
        }}<select v-model="filters.selection.account">
          <option :value="0">{{ words.all }}</option>
          <option :value="-1">{{ words.unknown }}</option>
          <option v-for="number in accounts" :key="number" :value="number">{{ words.account }} {{ number }}</option>
        </select></label
      >
      <label
        >{{ words.state
        }}<select v-model="filters.selection.status">
          <option value="">{{ words.all }}</option>
          <option v-for="status in sessionStatuses" :key="status" :value="status">
            {{ t.status.session[status] }}
          </option>
          <option value="unknown">{{ words.unknown }}</option>
        </select></label
      >
      <label v-if="grouping"
        >{{ words.group
        }}<select v-model="filters.group">
          <option value="default">{{ words.original }}</option>
          <option value="provider">{{ words.provider }}</option>
          <option value="kind">{{ words.kind }}</option>
          <option value="status">{{ words.state }}</option>
        </select></label
      >
      <button v-if="filters.active" type="button" class="button quiet" @click="filters.clear()">
        {{ words.clear }}
      </button>
    </div>
  </details>
</template>
<style scoped>
.session-filters {
  margin: 4px var(--overview-padding, 10px) 8px;
  font-size: var(--text-s);
  color: var(--muted);
}
summary {
  cursor: pointer;
  width: fit-content;
}
.filter-options {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: end;
  padding-block: 6px;
}
label {
  display: grid;
  gap: 3px;
  min-width: 0;
}
select {
  max-width: 100%;
  min-height: 26px;
}
</style>
