<script setup lang="ts">
import { computed } from 'vue'
import { sessionStatuses } from '../../../../shared/session'
import { useSessionFilters } from '../../stores/session-filters'
import { useSessionsStore } from '../../stores/sessions'
import { useMessages } from '../../composables/use-i18n'
import { providerOf, providerName, type StatusChoice } from '../../sessions/session-identity'

const props = defineProps<{ grouping?: boolean; terminalProviders?: readonly string[] }>()
const filters = useSessionFilters()
const sessions = useSessionsStore()
const t = useMessages()
const words = computed(() => t.value.providerSettings)
const providers = computed(
  () => new Set([...(sessions.sessions ?? []).map(providerOf), ...(props.terminalProviders ?? [])])
)
/** Das Auswahlfeld zeigt den Status, wenn genau einer gewählt ist, sonst „Alle“, und setzt genau einen (app-rahmen/72). */
const status = computed({
  get: () => (filters.selection.status?.length === 1 ? filters.selection.status[0]! : ''),
  set: (value: StatusChoice | '') => {
    filters.selection.status = value ? [value] : []
  }
})
const accounts = computed(
  () => new Set((sessions.sessions ?? []).flatMap((row) => (row.accountNumber ? [row.accountNumber] : [])))
)
</script>
<template>
  <details class="session-filters">
    <summary>{{ filters.active ? words.filtered : words.filters }}</summary>
    <div class="session-filter-options">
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
        }}<select v-model="status">
          <option value="">{{ words.all }}</option>
          <option v-for="one in sessionStatuses" :key="one" :value="one">
            {{ t.status.session[one] }}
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
.session-filter-options {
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
