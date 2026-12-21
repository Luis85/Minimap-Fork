<script setup lang="ts">
import type { PullRequest } from '../../../../shared/pull-requests'
import { useMessages, currentLocale } from '../../composables/use-i18n'
import { usePullRequestsStore } from '../../stores/pull-requests'
import { computed } from 'vue'
import { active } from '../../pull-requests/list'
const props = defineProps<{ pr: PullRequest; head: string }>()
const store = usePullRequestsStore()
const t = useMessages()
const m = computed(() => t.value.pullRequests)
const notes = computed(() => props.pr.notes)
const busy = computed(() => store.saving || store.loading)
const selected = defineModel<number[]>({ required: true })
</script>
<template>
  <template v-if="store.tab === 'history'">
    <p v-for="(change, i) in pr.assignments" :key="i">
      {{ new Date(change.at).toLocaleString(currentLocale()) }} · {{ change.from || m.notAssigned }} →
      {{ change.to || m.notAssigned }}
    </p>
    <p v-if="pr.approval">
      {{ m.approved }} · {{ pr.approvedAt ? new Date(pr.approvedAt).toLocaleString(currentLocale()) : '' }} ·
      {{ pr.approval }}
    </p>
  </template>
  <p v-if="!notes.length">{{ m.noNotes }}</p>
  <div class="pr-panel" v-for="(note, i) in notes" :key="i">
    <div class="pr-row">
      <small
        >{{ new Date(note.createdAt).toLocaleString(currentLocale()) }} ·
        {{ note.resolved ? m.resolved : m.open }}</small
      >
      <span v-if="note.head !== head" class="pr-warning">{{ m.stale }}</span>
      <code>{{ note.head }}</code>
    </div>
    <p class="body">{{ note.text }}</p>
    <div v-if="active(pr) && store.tab !== 'history'" class="pr-row">
      <button
        class="button"
        v-if="!note.resolved"
        :disabled="busy"
        @click="store.change({ kind: 'resolve', id: pr.id, index: i })"
      >
        {{ m.resolve }}
      </button>
      <label><input v-model="selected" type="checkbox" :value="i" /> {{ m.handoff }}</label>
    </div>
  </div>
</template>
<style scoped>
.body {
  white-space: pre-wrap;
}
</style>
