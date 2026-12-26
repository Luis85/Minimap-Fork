<script setup lang="ts">
/** Pull Requests des Backlogs: eine Gruppe mit dem, was mit ihnen geschieht, oder ohne `lane` die ganze Liste. */
import type { RemotePull } from '../../../../../shared/remote/pulls'
import { useRemoteText } from '../../composables/use-remote-text'
import type { Lane } from '../../pulls/pull-list'
import PullRow from './PullRow.vue'
import { pullLooks } from '../../state-looks'
import StateWord from '../ui/StateWord.vue'

defineProps<{
  lane: Lane | undefined
  rows: RemotePull[]
  /** Die Kennung des geöffneten Pull Requests. */
  selected: string | undefined
}>()
defineEmits<{ open: [pull: RemotePull] }>()
const t = useRemoteText()
</script>

<template>
  <section>
    <h2 v-if="lane"><StateWord :look="pullLooks[lane]" :text="`${t.pulls.lanes[lane]} · ${rows.length}`" /></h2>
    <ul class="rows">
      <li v-for="pull in rows" :key="pull.id">
        <PullRow
          :pull="pull"
          :stated="!lane"
          :aria-current="selected === pull.id || undefined"
          @click="$emit('open', pull)"
        />
      </li>
    </ul>
  </section>
</template>
