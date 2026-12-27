<script setup lang="ts">
/** Pull Requests des Backlogs: eine Gruppe mit dem, was mit ihnen geschieht, oder ohne `lane` die ganze Liste. */
import type { RemotePull } from '../../../../../shared/remote/pulls'
import { useRemoteText } from '../../composables/use-remote-text'
import type { Lane } from '../../pulls/pull-list'
import GroupTitle from '../ui/GroupTitle.vue'
import PullRow from './PullRow.vue'

defineProps<{
  lane: Lane | undefined
  rows: RemotePull[]
  /** Die Kennungen derer, an denen ein Chat arbeitet. */
  working: ReadonlySet<string>
  /** Das Projekt, das schon über der Liste steht; leer: keines. */
  within: string
  /** Die Kennung des geöffneten Pull Requests. */
  selected: string | undefined
}>()
defineEmits<{ open: [pull: RemotePull] }>()
const t = useRemoteText()
</script>

<template>
  <section class="-mx-2">
    <GroupTitle v-if="lane">{{ t.pulls.lanes[lane] }} · {{ rows.length }}</GroupTitle>
    <ul class="m-0 list-none p-0">
      <li v-for="pull in rows" :key="pull.id">
        <PullRow
          :pull="pull"
          :working="working.has(pull.id)"
          :named="pull.project !== within"
          :aria-current="selected === pull.id || undefined"
          @click="$emit('open', pull)"
        />
      </li>
    </ul>
  </section>
</template>
