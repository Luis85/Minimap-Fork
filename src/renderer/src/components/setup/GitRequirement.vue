<script setup lang="ts">
import { computed, onMounted, onScopeDispose, ref, shallowRef } from 'vue'
import type { GitRequirement } from '../../../../shared/git/git-requirement'
import { gitMinimum } from '../../../../shared/git/git-version'
import type { gitWatchRequirement } from '../../../../shared/plugins/git/operations'
import { followStream } from '../../app/follow-stream'
import { useDomEvent } from '../../composables/use-dom-event'
import { useStartMessages } from '../../composables/use-start-i18n'

const props = defineProps<{ project: boolean }>()
const t = useStartMessages()
const words = computed(() => t.value.gitActions.installation)
const status = shallowRef<GitRequirement>()
const checking = ref(false)
const failed = ref(false)
const installation = computed(() => status.value?.installation)
const problem = computed(() => failed.value || installation.value?.state !== 'ready')
const repository = computed(() => status.value?.repository)
const detail = computed(() => {
  if (problem.value) return [words.value.required(gitMinimum), words.value.install].join(' ')
  const state = repository.value
  return state === 'untrusted' || state === 'unavailable' ? words.value[state] : undefined
})
const visible = computed(() => (status.value || failed.value) && (!props.project || !!detail.value))
const label = computed(() => {
  const git = installation.value
  if (failed.value || !git) return words.value.failed
  return [words.value[git.state], git.version].filter(Boolean).join(' ')
})
let leave = (): void => undefined
onScopeDispose(() => leave())

function show(value: GitRequirement): void {
  status.value = value
  failed.value = false
  checking.value = false
}

/** Folgt Installation und Repository (`git.watch-requirement`) neu; `refresh` sucht Git noch einmal. */
function check(refresh = false): void {
  if (checking.value) return
  checking.value = true
  leave()
  leave = followStream<typeof gitWatchRequirement>(
    'git.watch-requirement',
    { refresh },
    {
      snapshot: show,
      change: show,
      failed() {
        failed.value = true
        checking.value = false
      }
    }
  )
}
onMounted(() => check())
useDomEvent('window', 'focus', () => check())
</script>

<template>
  <section v-if="visible" class="git-requirement" :class="{ problem: detail }">
    <div role="status">
      <strong>{{ label }}</strong>
      <span v-if="installation?.file" class="mono path" :title="installation.file">{{ installation.file }}</span>
      <p v-if="detail">{{ detail }}</p>
    </div>
    <button type="button" class="button small" :disabled="checking" @click="check(true)">
      {{ checking ? words.checking : words.check }}
    </button>
  </section>
</template>

<style scoped>
.git-requirement {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 6px 16px;
  font-size: var(--text-s);
  color: var(--muted);
}
.git-requirement > div {
  min-width: 0;
  overflow-wrap: anywhere;
}
.path {
  margin-inline-start: 10px;
}
.problem {
  background: var(--red-bg);
  color: var(--red);
}
.problem p {
  margin: 3px 0;
}
.git-requirement button {
  flex: none;
}
</style>
