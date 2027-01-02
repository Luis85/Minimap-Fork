<script setup lang="ts">
/** Die Prüfungen der Plattform mit Ergebnis und Dauer, Fehlgeschlagene zuerst. */
import UButton from '@nuxt/ui/components/Button.vue'
import { ListChecks } from '@lucide/vue'
import { computed } from 'vue'
import type { RemotePullView } from '../../../../../shared/remote/pulls'
import { useRemoteText } from '../../composables/use-remote-text'
import { durationWord } from '../../../costs/format'
import { inUrgency } from '../../pulls/pull-words'
import { checkLooks } from '../../state-looks'
import StateWord from '../ui/StateWord.vue'
import ViewEmpty from '../ui/ViewEmpty.vue'

const props = defineProps<{ checks: RemotePullView['view']['checks']; fix: 'ready' | 'waits' | undefined }>()
defineEmits<{ fix: [] }>()
const t = useRemoteText()
const ordered = computed(() => inUrgency(props.checks ?? []))
</script>

<template>
  <ViewEmpty v-if="!checks?.length" :icon="ListChecks" :title="checks ? t.pulls.noChecks : t.pulls.notRead" />
  <template v-else>
    <UButton
      v-if="fix"
      class="my-1"
      color="neutral"
      variant="outline"
      :disabled="fix === 'waits'"
      @click="$emit('fix')"
      >{{ t.pulls.suggestFix }}</UButton
    >
    <ul class="m-0 list-none p-0">
      <li
        v-for="(check, index) in ordered"
        :key="index"
        data-slot="check"
        class="flex min-h-14 flex-col justify-center py-2"
      >
        <span data-slot="check-name" class="font-semibold wrap-anywhere">{{ check.name }}</span>
        <span class="mt-0.5 flex flex-wrap items-center gap-x-2.5 text-sm text-muted tabular-nums"
          ><StateWord :look="checkLooks[check.state]" :text="t.pulls.check[check.state]" /><span
            v-if="check.ms !== undefined"
            >{{ durationWord(check.ms) }}</span
          ></span
        >
      </li>
    </ul>
  </template>
</template>
