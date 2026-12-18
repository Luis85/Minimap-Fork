<script setup lang="ts">
/**
 * Eine Bindung des lokalen MCP-Zugangs (M15, Ticket 69): Session und Zustand als Wort, dazu nur die
 * Aktionen, die dieser Zustand zulässt.
 */
import { computed, ref } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useWorkContextMcpStore } from '../../stores/work-context-mcp'
import type { mcpRows } from '../../work-contexts/mcp'

const props = defineProps<{ id: string; row: ReturnType<typeof mcpRows>[number]; name: string }>()

const t = useMessages()
const words = computed(() => t.value.workContextMcp)
const mcp = useWorkContextMcpStore()
const copied = ref(false)
const binding = computed(() => props.row.binding.id)

async function copy(path: string): Promise<void> {
  copied.value = await mcp.copy(path)
}
</script>

<template>
  <li :data-state="row.binding.state">
    <span> {{ name }} · <strong>{{ words.states[row.binding.state] }}</strong> </span>
    <button v-if="row.copy" type="button" class="button small" @click="copy(row.copy)">
      {{ copied ? words.copied : words.copy }}
    </button>
    <button v-if="row.grant" type="button" class="button small" :disabled="mcp.busy" @click="mcp.grant(id, binding)">
      {{ words.grant }}
    </button>
    <button
      v-if="row.revoke"
      type="button"
      class="button small"
      :disabled="mcp.busy"
      :aria-label="words.revokeFor(name)"
      @click="mcp.revoke(binding)"
    >
      {{ words.revoke }}
    </button>
  </li>
</template>

<style scoped>
li {
  display: flex;
  gap: 10px;
  align-items: center;
  color: var(--muted);
  font-size: var(--text-s);
}

strong {
  color: var(--text);
  font-weight: inherit;
}
</style>
