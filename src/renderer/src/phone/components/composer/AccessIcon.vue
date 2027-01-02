<script setup lang="ts">
/** Das Zeichen einer Berechtigung, jede hat ihr eigenes. „Alles erlauben“ fällt auch ohne sein Wort auf (remote-control/283). */
import { Eye, Hand, Pencil, ShieldAlert } from '@lucide/vue'
import type { StartChoice } from '../../start/start-choice'

defineProps<{ profile: StartChoice['profile'] }>()
const icons = { 'read-only': Eye, approval: Pencil, 'ask-first': Hand, 'allow-all': ShieldAlert }
</script>

<template>
  <component
    :is="icons[profile]"
    :class="{ all: profile === 'allow-all' }"
    :data-profile="profile"
    aria-hidden="true"
  />
</template>

<style scoped>
.all {
  color: var(--amber);
}
</style>
