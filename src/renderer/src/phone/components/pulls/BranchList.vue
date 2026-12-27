<script setup lang="ts">
/** Eingeklappt: Branches, zu denen es keinen Pull Request gibt, mit Abstand zu main und Alter des letzten Commits. */
import { ChevronRight } from '@lucide/vue'
import type { RemoteBranch } from '../../../../../shared/remote/pulls'
import { useRemoteText } from '../../composables/use-remote-text'
import AgeWord from '../ui/AgeWord.vue'

/** `named`: Das Projekt steht dabei, weil die Liste mehrere mischt. */
defineProps<{ branches: RemoteBranch[]; named: boolean }>()
const t = useRemoteText()
</script>

<template>
  <details data-slot="branches" class="group -mx-2 mt-4">
    <summary
      class="flex min-h-11 cursor-pointer list-none items-center gap-1 rounded-lg px-3 text-sm font-semibold text-muted focus-visible:-outline-offset-2 [&::-webkit-details-marker]:hidden"
    >
      <ChevronRight class="size-4 flex-none group-open:rotate-90" aria-hidden="true" />
      <span>{{ t.pulls.branches }} · {{ branches.length }}</span>
    </summary>
    <ul class="m-0 list-none p-0">
      <li v-for="branch in branches" :key="branch.project + ' ' + branch.name" class="px-3 py-2">
        <span data-slot="branch" class="block wrap-anywhere">{{ branch.name }}</span>
        <span class="mt-0.5 flex flex-wrap gap-x-2.5 gap-y-0.5 text-sm text-muted">
          <span v-if="named">{{ branch.project }}</span>
          <span>{{ t.pulls.distance(branch) }}</span>
          <AgeWord v-if="branch.quietMs !== undefined" :ms="branch.quietMs" />
        </span>
      </li>
    </ul>
  </details>
</template>
