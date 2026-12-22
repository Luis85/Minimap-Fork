<script setup lang="ts">
import { ref, computed } from 'vue'
import { useGitCenterMessages } from '../../composables/use-git-center-messages'
import { useRepositoryState } from '../../composables/use-repository-state'
import { isFullHash } from '../../../../shared/git/history'
import { shortHash } from '../../git-bar/commit-labels'
import { worktreeName } from '../../../../shared/git/worktrees'
const props = defineProps<{ head: string | null }>()
const emit = defineEmits<{ compare: [base: string, tip: string] }>()
const messages = useGitCenterMessages()
const c = computed(() => messages.value.gitCenter)
const { present } = useRepositoryState()
const base = ref('')
const tip = ref('')
const choices = computed(() => {
  const items = present.value.flatMap((tree) => {
    if (!tree.head || !isFullHash(tree.head) || tree.state?.kind === 'missing') return []
    return [
      {
        id: tree.path,
        hash: tree.head,
        name: [tree.branch ?? worktreeName(tree.path), worktreeName(tree.path), shortHash(tree.head)].join(' · ')
      }
    ]
  })
  if (props.head) items.unshift({ id: '', hash: props.head, name: c.value.checkout + ' · ' + shortHash(props.head) })
  return items
})
const left = computed(() => choices.value.find((i) => i.id === base.value))
const right = computed(() => choices.value.find((i) => i.id === tip.value))
function compare() {
  if (left.value && right.value) emit('compare', left.value.hash, right.value.hash)
}
</script>
<template>
  <details v-if="choices.length > 1">
    <summary>{{ c.compareTrees }}</summary>
    <p>{{ c.committedTips }}</p>
    <label
      >{{ c.base
      }}<select v-model="base">
        <option v-for="item in choices" :key="item.id" :value="item.id">{{ item.name }}</option>
      </select></label
    >
    <label
      >{{ c.tip
      }}<select v-model="tip">
        <option v-for="item in choices" :key="item.id" :value="item.id">{{ item.name }}</option>
      </select></label
    >
    <button class="button small" :disabled="!left || !right || base === tip" @click="compare">{{ c.compare }}</button>
  </details>
</template>
<style scoped>
label {
  display: grid;
  gap: 4px;
  margin: 6px 0;
}
select {
  min-width: 0;
  color: inherit;
  background: var(--inset);
  border: 1px solid var(--field-line);
  padding: 5px;
  font: inherit;
}
</style>
