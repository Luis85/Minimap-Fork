<script setup lang="ts">
/** Was ein Mensch bei einer Sichtprüfung ansehen soll (checks/16), und welchem Stand sein Urteil gilt. */
import { computed } from 'vue'
import type { RemoteCheck } from '../../../../../shared/remote/checks'
import { useRemoteText } from '../../composables/use-remote-text'

const props = defineProps<{ text: string; ask: RemoteCheck['asks'][number] | undefined }>()
const t = useRemoteText()
const at = computed(() => {
  const { pull, commit } = props.ask ?? {}
  return [pull && t.value.checks.judge.pull(pull), commit && t.value.checks.judge.commit(commit.slice(0, 7))]
    .filter(Boolean)
    .join(' · ')
})
</script>

<template>
  <section data-slot="to-judge">
    <h2 class="mt-6 mb-1 text-sm font-semibold text-muted">{{ t.checks.judge.title }}</h2>
    <p class="m-0 whitespace-pre-line wrap-anywhere">{{ text }}</p>
    <p v-if="at" class="mt-1 mb-0 text-sm text-muted">{{ at }}</p>
  </section>
</template>
