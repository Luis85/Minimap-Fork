<script setup lang="ts">
/** Der Entwurf einer Idee, so weit er steht: nur, was es schon gibt. */
import { FileText } from '@lucide/vue'
import { isEmpty, type RemoteDraft } from '../../../../../shared/remote/draft'
import { useRemoteText } from '../../composables/use-remote-text'
import ViewEmpty from '../ui/ViewEmpty.vue'
import ScreenContent from '../frame/ScreenContent.vue'

defineProps<{ draft: RemoteDraft }>()
const t = useRemoteText()
const head = 'm-0 mb-1.5 text-lg font-bold text-highlighted'
const list = 'm-0 grid list-none gap-2 p-0'
const card = 'flex gap-3 rounded-lg border border-default bg-elevated px-3 py-2'
const number = 'min-w-[2ch] flex-none text-right text-muted tabular-nums'
</script>

<template>
  <ScreenContent tabindex="0" role="region" :aria-label="t.idea.draft">
    <ViewEmpty v-if="isEmpty(draft)" :icon="FileText" :title="t.idea.noDraft" />
    <div v-else class="grid gap-5 py-4 wrap-anywhere">
      <section v-if="draft.outcome">
        <h2 :class="head">{{ t.idea.outcome }}</h2>
        <p class="m-0 leading-relaxed whitespace-pre-wrap">{{ draft.outcome }}</p>
      </section>
      <section v-if="draft.open.length">
        <h2 :class="head">{{ t.idea.open }}</h2>
        <ul :class="list">
          <li v-for="(item, index) in draft.open" :key="index" :class="card">{{ item }}</li>
        </ul>
      </section>
      <section v-if="draft.decisions.length">
        <h2 :class="head">{{ t.idea.decisions }}</h2>
        <ol :class="list">
          <li v-for="(item, index) in draft.decisions" :key="index" :class="card">
            <span :class="number">{{ index + 1 }}</span
            ><span class="min-w-0"
              ><small v-if="item.topic" class="block text-sm text-muted">{{ item.topic }}</small>{{ item.answer }}</span
            >
          </li>
        </ol>
      </section>
      <section v-if="draft.tickets.length">
        <h2 :class="head">{{ t.idea.tickets }}</h2>
        <ol :class="list">
          <li v-for="(item, index) in draft.tickets" :key="index" :class="card">
            <span :class="number">{{ index + 1 }}</span><span class="min-w-0">{{ item }}</span>
          </li>
        </ol>
      </section>
    </div>
  </ScreenContent>
</template>
