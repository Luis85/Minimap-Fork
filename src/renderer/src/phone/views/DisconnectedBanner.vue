<script setup lang="ts">
/** Der Rechner antwortet nicht: Das Gezeigte bleibt stehen und nennt seinen Stand. */
import { computed } from 'vue'
import AppIcon from '../../components/ui/AppIcon.vue'
import { currentLocale } from '../../composables/use-i18n'
import { useRemoteText } from '../composables/use-remote-text'

const props = defineProps<{ seenAt: number | undefined }>()
const t = useRemoteText()
const seen = computed(
  () => props.seenAt && new Intl.DateTimeFormat(currentLocale(), { timeStyle: 'short' }).format(props.seenAt)
)
</script>

<template>
  <p class="offline" role="alert">
    <AppIcon name="warning" />{{ t.disconnected }}<template v-if="seen"> · {{ t.asOf(seen) }}</template>
  </p>
</template>

<style scoped>
.offline {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  padding: 10px 16px;
  color: var(--red);
  font-size: var(--text-m);
  background: var(--red-bg);
  border-bottom: 1px solid var(--red-line);
}
</style>
