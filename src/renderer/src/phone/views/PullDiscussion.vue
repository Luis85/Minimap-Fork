<script setup lang="ts">
/** Die Kommentare aus GitHub, der älteste zuerst, im Wortlaut als reiner Text. */
import type { RemotePullView } from '../../../../shared/remote-pulls'
import { useRemoteText } from '../composables/use-remote-text'
import AgeWord from './AgeWord.vue'

defineProps<{ comments: RemotePullView['view']['comments'] }>()
const t = useRemoteText()
</script>

<template>
  <p v-if="!comments?.items.length" class="empty">{{ comments ? t.pulls.noComments : t.pulls.noGithub }}</p>
  <template v-else>
    <p v-if="comments.total > comments.items.length" class="quiet">
      {{ t.pulls.newest(comments.items.length, comments.total) }}
    </p>
    <ul class="rows">
      <li v-for="(comment, index) in comments.items" :key="index">
        <p class="row-meta">
          <b>{{ comment.author }}</b><AgeWord v-if="comment.agoMs !== undefined" class="age" :ms="comment.agoMs" />
        </p>
        <p v-if="comment.place" class="place">{{ comment.place }}</p>
        <p class="body">{{ comment.body }}</p>
        <p v-if="comment.cut" class="quiet">{{ t.pulls.cut }}</p>
      </li>
    </ul>
  </template>
</template>

<style scoped>
.rows {
  margin-top: 6px;
}

li {
  padding: 12px 0;
}

li p {
  margin: 0 0 6px;
}

b {
  color: var(--text);
}

.age {
  margin-left: auto;
}

.place {
  font: var(--text-m) / 1.4 var(--mono);
  overflow-wrap: anywhere;
}

.body {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.quiet {
  color: var(--muted);
  font-size: var(--text-m);
}
</style>
