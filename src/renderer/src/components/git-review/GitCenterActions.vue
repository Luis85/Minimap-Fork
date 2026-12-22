<script setup lang="ts">
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import type { GitDiffTarget } from '../../../../shared/git/git-bar'
import type { CenterTool } from '../../git-bar/center-tools'
import { shortHash } from '../../git-bar/commit-labels'
const props = defineProps<{
  hash: string | undefined
  head: string | null
  target: GitDiffTarget | undefined
  pinned: string
}>()
defineEmits<{ pin: [hash: string]; compare: []; tool: [value: CenterTool]; history: [path: string, hash: string] }>()
const messages = useMessages()
const c = computed(() => messages.value.gitCenter)
const revision = computed(() => props.hash ?? props.head)
const tracked = computed(() =>
  props.target && props.target.kind !== 'stash' && props.target.kind !== 'untracked' ? props.target : undefined
)
const pinLabel = computed(() => (props.pinned ? c.value.base + ' · ' + shortHash(props.pinned) : c.value.choose))
</script>
<template>
  <div class="commands">
    <button v-if="revision" class="button small" @click="$emit('tool', { kind: 'tree', hash: revision, path: '' })">
      {{ c.tree }}
    </button>
    <button
      v-if="hash"
      class="button small"
      :aria-pressed="pinned === hash"
      @click="$emit('pin', pinned === hash ? '' : hash)"
    >
      {{ pinLabel }}
    </button>
    <button v-if="hash" class="button small" @click="$emit('compare')">{{ c.compare }}</button>
    <template v-if="tracked">
      <button v-if="revision" class="button small" @click="$emit('history', tracked.path, revision)">
        {{ c.fileLog }}
      </button>
      <button
        v-if="revision"
        class="button small"
        @click="$emit('tool', { kind: 'tree', hash: revision, path: tracked.path })"
      >
        {{ c.file }}
      </button>
      <button
        v-if="!hash"
        class="button small"
        @click="$emit('tool', { kind: 'versions', path: tracked.path, hash: head })"
      >
        {{ c.versions }}
      </button>
    </template>
  </div>
</template>
<style scoped>
.commands {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  padding: 4px 12px 8px;
}
</style>
