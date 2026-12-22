<script setup lang="ts">
import { shallowRef, computed } from 'vue'
import { api } from '../../app/api'
import { useMessages } from '../../composables/use-i18n'
import { stashLabel, stashFileRows } from '../../git-bar/stash-rows'
import type { GitDiffTarget } from '../../../../shared/git/git-bar'
import type { Stash } from '../../../../shared/git/stashes'
import { latest } from '../../util/latest'
import { reportError } from '../../errors/report-error'
defineProps<{ stashes: Awaited<ReturnType<typeof api.gitBar.stashes>> }>()
defineEmits<{ open: [target: GitDiffTarget]; ignored: [] }>()
const t = useMessages()
const chosen = shallowRef<Stash>()
const result = shallowRef<Awaited<ReturnType<typeof api.gitBar.stashFiles>>>()
const next = latest()
const rows = computed(() => (chosen.value && result.value?.ok ? stashFileRows(chosen.value, result.value.files) : []))
async function toggle(stash: Stash) {
  const current = next()
  result.value = undefined
  if (chosen.value?.hash === stash.hash) {
    chosen.value = undefined
    return
  }
  chosen.value = stash
  try {
    const files = await api.gitBar.stashFiles({ hash: stash.hash, untracked: stash.untracked })
    if (current()) result.value = files
  } catch (error) {
    if (current()) result.value = { ok: false, reason: 'git' }
    reportError('Stash im Kontrollzentrum lesen', error)
  }
}
const notice = computed(() => {
  if (!result.value) return t.value.gitBar.loading
  if (!result.value.ok) return t.value.gitBar.reasons[result.value.reason]
  if (result.value.fileCount > rows.value.length)
    return t.value.gitStashes.moreFiles(result.value.fileCount - rows.value.length)
  return rows.value.length ? '' : t.value.gitCenter.emptyResult
})
</script>
<template>
  <button class="row ignored" @click="$emit('ignored')">{{ t.gitCenter.ignored }}</button>
  <details v-if="stashes?.ok">
    <summary>{{ t.gitCenter.stash }} · {{ stashes.stashes.length }}</summary>
    <template v-for="stash in stashes.stashes" :key="stash.index">
      <button class="row" :aria-expanded="chosen?.hash === stash.hash" @click="toggle(stash)">
        {{ t.gitStashes.diffOrigin(stash.index) }} · {{ stashLabel(stash) }}
      </button>
      <div v-if="chosen?.hash === stash.hash" class="files">
        <p v-if="notice">{{ notice }}</p>
        <button v-for="row in rows" :key="row.key" class="row" @click="$emit('open', row.target)">
          {{ row.path }}
        </button>
      </div>
    </template>
  </details>
</template>
<style scoped>
.files {
  padding-left: 12px;
}
.ignored {
  color: var(--muted);
}
</style>
