<script setup lang="ts">
/** Die laufenden Sessions, nach Status gruppiert: Was dich braucht, steht oben. */
import { computed } from 'vue'
import type { RemoteRow } from '../../../../shared/remote'
import NativeProviderMark from '../../components/sessions/NativeProviderMark.vue'
import { statusClass, statusCountWord } from '../../sessions/status'
import { useRemoteText } from '../composables/use-remote-text'
import { providerOf, sessionGroups } from '../session-groups'

/** Ohne `rows` ist die erste Liste noch unterwegs. */
const props = defineProps<{ rows: RemoteRow[] | undefined; selected: string | undefined }>()
defineEmits<{ open: [row: RemoteRow] }>()
const t = useRemoteText()
const groups = computed(() => sessionGroups(props.rows ?? []))
</script>

<template>
  <header class="top">
    <h1>{{ t.tabs.sessions }}</h1>
  </header>
  <div class="scroll">
    <p v-if="rows && !groups.length" class="empty">{{ t.noSessions }}</p>
    <section v-for="group in groups" :key="group.status" :class="statusClass(group.status)">
      <h2 class="status-label">
        <span class="status-dot" /><span class="status-word"
          >{{ group.rows.length }} {{ statusCountWord(group.status, group.rows.length) }}</span
        >
      </h2>
      <ul class="rows">
        <li v-for="row in group.rows" :key="row.id">
          <button
            type="button"
            class="row-button"
            :aria-current="selected === row.id || undefined"
            @click="$emit('open', row)"
          >
            <span class="row-title">{{ row.title }}</span>
            <span class="row-meta">
              <span class="word"><NativeProviderMark :provider="providerOf(row)" />{{ row.project }}</span>
              <span>{{ t.place[row.kind] }}</span>
            </span>
          </button>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
h2 {
  display: flex;
}
</style>
