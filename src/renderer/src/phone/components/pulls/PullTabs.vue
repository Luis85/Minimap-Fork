<script setup lang="ts">
/** Die Abschnitte eines Pull Requests als Reiter. Der Inhalt steht darunter (`PullView.vue`). */
import { usePrMessages } from '../../../composables/use-pr-messages'
import { onTabKeys } from '../../../util/tab-keys'
import { useRemoteText } from '../../composables/use-remote-text'
import { pullTabWord } from '../../pulls/pull-words'
import { pullTabs, type PullTab } from '../../route'

/** `panel`: die Kennung des Inhalts darunter. */
defineProps<{ panel: string }>()
const tab = defineModel<PullTab>({ required: true })
const t = useRemoteText()
const messages = usePrMessages()
</script>

<template>
  <div
    data-slot="pull-tabs"
    class="flex flex-none border-b border-default px-2 max-[359px]:px-1"
    role="tablist"
    :aria-label="t.pulls.one"
    @keydown="onTabKeys($event, pullTabs, tab, (name) => (tab = name))"
  >
    <button
      v-for="name in pullTabs"
      :key="name"
      type="button"
      role="tab"
      class="-mb-px min-h-11 flex-auto cursor-pointer border-0 border-b-2 border-solid border-transparent bg-transparent px-1 text-sm whitespace-nowrap max-[359px]:px-0 max-[359px]:text-[13px] font-medium text-muted focus-visible:-outline-offset-2 aria-selected:border-primary aria-selected:font-semibold aria-selected:text-highlighted"
      :data-tab="name"
      :aria-controls="tab === name ? panel : undefined"
      :aria-selected="tab === name"
      :tabindex="tab === name ? 0 : -1"
      @click="tab = name"
    >
      {{ pullTabWord(name, messages.pullRequests) }}
    </button>
  </div>
</template>
