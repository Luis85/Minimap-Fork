<script setup lang="ts">
import { computed } from 'vue'
import { agentMark } from '../../agent-inbox/profiles'
import { useInboxViewStore } from '../../stores/inbox-view'
import { useMessages } from '../../composables/use-i18n'
const props = defineProps<{ id: string; mailbox: boolean }>()
const memory = useInboxViewStore()
const t = useMessages()
const mark = computed(() => memory.preferences.marks?.[props.id] ?? agentMark(props.id, props.mailbox))
</script>
<template>
  <span
    class="agent-mark"
    :data-accent="mark.accent"
    :title="mailbox ? t.inboxProfile.external : t.inboxProfile.claude"
    aria-hidden="true"
    >{{ mark.symbol }}</span
  >
</template>
<style scoped>
.agent-mark {
  margin-inline-end: 6px;
  color: var(--muted);
}
[data-accent='teal'] {
  color: var(--stage-teal);
}
[data-accent='violet'] {
  color: var(--stage-violet);
}
[data-accent='stone'] {
  color: var(--stage-stone);
}
[data-accent='moss'] {
  color: var(--stage-moss);
}
</style>
