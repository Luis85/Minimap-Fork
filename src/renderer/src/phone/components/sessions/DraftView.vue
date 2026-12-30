<script setup lang="ts">
/** Der Entwurf einer Idee, so weit er steht: nur, was es schon gibt. */
import { FileText } from '@lucide/vue'
import { isEmpty, type RemoteDraft } from '../../../../../shared/remote/draft'
import { computed } from 'vue'
import { useRemoteText } from '../../composables/use-remote-text'
import ViewEmpty from '../ui/ViewEmpty.vue'
import ScreenContent from '../frame/ScreenContent.vue'
import DraftList from './DraftList.vue'

const props = defineProps<{ draft: RemoteDraft }>()
const t = useRemoteText()
const decisions = computed(() => props.draft.decisions.map(({ topic, answer: text }) => ({ topic, text })))
const tickets = computed(() => props.draft.tickets.map((text) => ({ text })))
</script>

<template>
  <ScreenContent tabindex="0" role="region" :aria-label="t.idea.draft">
    <ViewEmpty v-if="isEmpty(draft)" :icon="FileText" :title="t.idea.noDraft" />
    <div v-else class="grid gap-5 py-4 wrap-anywhere">
      <section v-if="draft.outcome">
        <h2 class="m-0 mb-1.5 text-lg font-bold text-highlighted">{{ t.idea.outcome }}</h2>
        <p class="m-0 leading-relaxed whitespace-pre-wrap">{{ draft.outcome }}</p>
      </section>
      <section v-if="draft.open.length">
        <h2 class="m-0 mb-1.5 text-lg font-bold text-highlighted">{{ t.idea.open }}</h2>
        <ul class="m-0 grid list-none gap-2 p-0">
          <li
            v-for="(item, index) in draft.open"
            :key="index"
            class="flex gap-3 rounded-lg border border-default bg-elevated px-3 py-2"
          >
            {{ item }}
          </li>
        </ul>
      </section>
      <DraftList v-if="decisions.length" :title="t.idea.decisions" :items="decisions" />
      <DraftList v-if="tickets.length" :title="t.idea.tickets" :items="tickets" />
    </div>
  </ScreenContent>
</template>
