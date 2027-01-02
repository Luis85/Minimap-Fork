<script setup lang="ts">
/** Ein Kommentar der Plattform als reiner Text. */
import type { RemotePullView } from '../../../../../shared/remote/pulls'
import { useRemoteText } from '../../composables/use-remote-text'
import AgeWord from '../ui/AgeWord.vue'

defineProps<{ comment: NonNullable<RemotePullView['view']['comments']>['items'][number] }>()
const t = useRemoteText()
</script>

<template>
  <li class="min-w-0 rounded-xl border border-default bg-elevated px-4 py-3">
    <p class="m-0 flex flex-wrap gap-x-2.5 text-sm text-muted">
      <b class="text-default">{{ comment.author }}</b><AgeWord v-if="comment.agoMs !== undefined" :ms="comment.agoMs" />
    </p>
    <p v-if="comment.place" class="mt-1 mb-0 font-mono text-sm wrap-anywhere text-muted">{{ comment.place }}</p>
    <p data-slot="comment-text" class="mt-1 mb-0 wrap-anywhere whitespace-pre-wrap">{{ comment.body }}</p>
    <p v-if="comment.cut" class="mt-1 mb-0 text-sm text-muted">{{ t.pulls.cut }}</p>
  </li>
</template>
