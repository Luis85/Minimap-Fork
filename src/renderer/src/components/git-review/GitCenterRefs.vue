<script setup lang="ts">
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { worktreeName } from '../../../../shared/git/worktrees'
import { worktreeStateText } from '../../sessions/worktree-facts'
import { useWorktreesStore } from '../../stores/worktrees'
import type { BranchesInfo, LocalBranch } from '../../../../shared/git/branches'
import type { GitBarReason } from '../../../../shared/git/git-bar'
defineProps<{ branches: BranchesInfo | undefined; reason: GitBarReason | undefined }>()
defineEmits<{ retry: []; browse: [name: string] }>()
const trees = useWorktreesStore()
const messages = useMessages()
const t = computed(() => messages.value.gitBar)
const c = computed(() => messages.value.gitCenter)
function tracking(b: LocalBranch) {
  return b.upstream ? [b.upstream, t.value.ahead(b.ahead), t.value.behind(b.behind)].join(' · ') : t.value.noUpstream
}
const worktrees = computed(() =>
  trees.worktrees.map((tree) => ({
    path: tree.path,
    branch: tree.branch ?? t.value.detached,
    state: worktreeStateText(tree) || c.value.unknown
  }))
)
</script>
<template>
  <details v-if="trees.available || trees.worktrees.length" open>
    <summary>{{ c.trees }} · {{ trees.worktrees.length }}</summary>
    <div v-for="tree in worktrees" :key="tree.path" class="tree">
      <bdi>{{ tree.branch }}</bdi>
      <small>{{ tree.state }}</small>
      <details class="path">
        <summary :title="tree.path">{{ worktreeName(tree.path) }}</summary>
        <bdi>{{ tree.path }}</bdi>
      </details>
    </div>
  </details>
  <p v-else>{{ c.trees }} · {{ c.unknown }}</p>
  <template v-if="branches">
    <details open>
      <summary>{{ c.local }} · {{ branches.local.length }}</summary>
      <button class="row" v-for="b in branches.local" :key="b.name" @click="$emit('browse', 'refs/heads/' + b.name)">
        {{ b.current ? 'HEAD · ' : '' }}{{ b.name }}
        <small>{{ tracking(b) }}</small>
      </button>
    </details>
    <details>
      <summary>{{ c.remote }} · {{ branches.remote.length }}</summary>
      <button
        class="row"
        v-for="b in branches.remote"
        :key="b.name"
        @click="$emit('browse', 'refs/remotes/origin/' + b.name)"
      >
        {{ b.name }}<small>{{ b.subject }}</small>
      </button>
    </details>
  </template>
  <p v-else-if="reason" role="alert">
    {{ c.readError(c.local, t.reasons[reason]) }}
    <button class="button small" @click="$emit('retry')">{{ t.retry }}</button>
  </p>
</template>
