<script setup lang="ts">
/** Warum ein Start scheiterte und wie es weitergeht: noch einmal, oder in den Chat, der schon begann (remote-control/449). */
import { computed } from 'vue'
import UButton from '@nuxt/ui/components/Button.vue'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'

const props = defineProps<{
  why?: string | undefined
  /** Erst die Auswahl im Eingabefeld korrigieren. Ein Zweig würde sonst den alten Auftrag wiederholen. */
  changeSelection?: boolean
  /** Der Chat, den der erste Versuch schon begann. */
  chat?: string | undefined
}>()
defineEmits<{ retry: [] }>()
defineSlots<{ default?(): unknown }>()
const t = useRemoteText()
const { sessions, navigation } = usePhone()
const first = computed(() => sessions.rows.value?.find(({ id }) => id === props.chat))
</script>

<template>
  <div class="why">
    <span role="alert">{{ why }}</span>
    <UButton v-if="!changeSelection" color="neutral" variant="outline" @click="$emit('retry')">{{ t.retry }}</UButton>
    <UButton v-if="first" color="neutral" variant="outline" @click="navigation.openSession(first)">{{
      t.tree.toOpen
    }}</UButton>
    <slot />
  </div>
</template>

<style scoped>
.why {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  margin-bottom: 8px;
  overflow-wrap: anywhere;
}

.why > [role='alert'] {
  flex: 1 1 12rem;
}
</style>
