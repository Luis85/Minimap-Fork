<script setup lang="ts">
/** Die geänderten Dateien; die erste steht mit ihrem Diff da. */
import { FileDiff } from '@lucide/vue'
import { computed } from 'vue'
import type { RemotePullView } from '../../../../../shared/remote/pulls'
import { usePrMessages } from '../../../composables/use-pr-messages'
import { useRemoteText } from '../../composables/use-remote-text'
import ViewEmpty from '../ui/ViewEmpty.vue'
import PullFile from './PullFile.vue'

const props = defineProps<{ files: RemotePullView['view']['files'] }>()
const t = useRemoteText()
const messages = usePrMessages()
const items = computed(() => props.files?.items ?? [])
</script>

<template>
  <ViewEmpty v-if="!files" :icon="FileDiff" :title="t.pulls.noDiff" />
  <ViewEmpty v-else-if="!files.total" :icon="FileDiff" :title="messages.pullRequests.emptyDiff" />
  <template v-else>
    <p class="mt-1 mb-3 text-sm text-muted tabular-nums">
      {{ t.pulls.files(files.total) }} · +{{ files.added }} −{{ files.removed }}
    </p>
    <PullFile v-for="(file, index) in items" :key="file.path" :file="file" :open="index === 0" />
    <p v-if="files.total > items.length" class="m-0 text-sm text-muted">
      {{ t.pulls.first(items.length, files.total) }}
    </p>
  </template>
</template>
