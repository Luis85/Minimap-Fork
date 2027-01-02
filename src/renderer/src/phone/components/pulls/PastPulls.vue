<script setup lang="ts">
/** Was im gewählten Projekt erledigt ist, die neuesten zuerst (remote-control/321): zum Nachlesen, ohne Baum und ohne Ziehen. */
import { GitMerge } from '@lucide/vue'
import { computed } from 'vue'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import { pullsIn } from '../../pulls/pull-list'
import LoadingState from '../ui/LoadingState.vue'
import ReachedEnd from '../ui/ReachedEnd.vue'
import ViewEmpty from '../ui/ViewEmpty.vue'
import PullMenu from './PullMenu.vue'
import PullRow from './PullRow.vue'

const { backlog, navigation, opened, project } = usePhone()
const { rows, loading, failed, nextOf, more } = backlog.past
const { selected } = opened
const t = useRemoteText()
const shown = computed(() => pullsIn(rows.value ?? [], project.value))
const next = computed(() => nextOf(project.value))
</script>

<template>
  <ul v-if="shown.length" class="-mx-2 my-0 list-none p-0">
    <li v-for="pull in shown" :key="pull.id" class="flex items-start rounded-lg">
      <PullRow
        class="min-w-0 flex-1"
        :pull="pull"
        :named="pull.project !== project"
        :aria-current="selected === pull.id || undefined"
        @click="navigation.go({ tab: 'pulls', pull })"
      />
      <PullMenu v-if="pull.url" :pull="pull" :ways="undefined" :deeds="{}" />
    </li>
  </ul>
  <ViewEmpty v-else-if="rows && !next && !failed" :icon="GitMerge" :title="t.pulls.noneDone" />
  <LoadingState
    :text="t.waits.done"
    form="rows"
    v-if="failed || loading || !rows"
    :failed="failed"
    @retry="more(project)"
  />
  <!-- Nach jeder Seite ein neues: Steht es noch im Bild, lädt gleich die nächste. -->
  <ReachedEnd v-else-if="next" :key="next" @reached="more(project)" />
</template>
