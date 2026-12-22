<script setup lang="ts">
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import type { GitDiffTarget } from '../../../../shared/git/git-bar'
import AppIcon from '../ui/AppIcon.vue'
import { changeGroups, isShownDiff } from '../../git-bar/file-rows'
import type { WorkingState } from '../../../../shared/git/working-changes'
const props = defineProps<{ working: WorkingState; target: GitDiffTarget | undefined }>()
defineEmits<{ open: [target: GitDiffTarget] }>()
const groups = computed(() => {
  const files = changeGroups(props.working.changes)
  return [
    [c.value.conflicts, files.conflicts],
    [t.value.changes.staged, files.staged],
    [t.value.changes.unstaged, files.unstaged]
  ] as const
})

const messages = useMessages()
const t = computed(() => messages.value.gitBar)
const c = computed(() => messages.value.gitCenter)
</script>
<template>
  <h2>{{ t.changes.title }} · {{ c.count(working.changes.length) }}</h2>
  <p v-if="!working.changes.length">{{ t.changes.clean }}</p>
  <template v-for="[label, files] in groups" :key="label">
    <details v-if="files.length" open>
      <summary>{{ label }} · {{ files.length }}</summary>
      <button
        v-for="file in files"
        :key="file.key"
        class="row"
        :aria-pressed="isShownDiff(target, file.target)"
        @click="$emit('open', file.target)"
      >
        <AppIcon name="right" class="row-arrow" />
        <bdi>{{ file.path }}</bdi>
        <small
          >{{ file.target.kind === 'staged' ? t.changes.staged : c.files }} · {{ t.kinds[file.change].word }}</small
        >
      </button>
    </details>
  </template>
</template>
