<script setup lang="ts">
/** Die Kommentare der Plattform, der älteste zuerst, im Wortlaut als reiner Text. */
import { MessageSquare } from '@lucide/vue'
import type { RemotePullView } from '../../../../../shared/remote/pulls'
import { useRemoteText } from '../../composables/use-remote-text'
import ViewEmpty from '../ui/ViewEmpty.vue'
import PullComment from './PullComment.vue'

defineProps<{ comments: RemotePullView['view']['comments'] }>()
const t = useRemoteText()
</script>

<template>
  <ViewEmpty
    v-if="!comments?.items.length"
    :icon="MessageSquare"
    :title="comments ? t.pulls.noComments : t.pulls.notRead"
  />
  <template v-else>
    <p v-if="comments.total > comments.items.length" class="mt-1 mb-3 text-sm text-muted">
      {{ t.pulls.newest(comments.items.length, comments.total) }}
    </p>
    <ul class="m-0 grid list-none gap-3 p-0">
      <PullComment v-for="(comment, index) in comments.items" :key="index" :comment="comment" />
    </ul>
  </template>
</template>
