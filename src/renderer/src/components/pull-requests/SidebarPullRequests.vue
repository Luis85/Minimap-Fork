<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useSidebarActions } from '../../composables/use-sidebar-actions'
import { usePullRequestsStore } from '../../stores/pull-requests'
import { nameOf } from '../../pull-requests/list'

const t = useMessages()
const m = computed(() => t.value.pullRequests)
const actions = useSidebarActions()
const store = usePullRequestsStore()
const favorites = computed(() => store.items.filter((pr) => pr.favorite))
onMounted(() => {
  if (!store.snapshot && !store.loading) void store.load()
})
async function show(id?: string) {
  if (!(await actions.openPage('pullRequests'))) return
  if (id) store.open(id)
  else store.showList('')
}
</script>
<template>
  <section class="pr-sidebar">
    <button class="button" @click="show()">{{ m.title }}</button>
    <details open>
      <summary>{{ m.filters.favorites }} · {{ favorites.length }}</summary>
      <p v-if="!favorites.length">{{ store.loading ? m.loading : m.emptyFavorites }}</p>
      <button
        v-for="pr in favorites"
        :key="pr.id"
        class="entry"
        :aria-current="store.id === pr.id ? 'page' : undefined"
        @click="show(pr.id)"
      >
        {{ nameOf(pr)
        }}<small>{{ pr.merged ? m.merged : pr.closed ? m.closed : pr.stage ? m.stages[pr.stage] : m.unknown }}</small>
      </button>
    </details>
  </section>
</template>
<style scoped>
.pr-sidebar {
  padding: 10px;
  overflow: auto;
  min-width: 0;
}
summary {
  margin: 12px 0;
  cursor: pointer;
}
.entry {
  display: grid;
  width: 100%;
  text-align: left;
  color: inherit;
  background: transparent;
  border: 0;
  border-radius: var(--radius-m);
  cursor: pointer;
  padding: 7px;
  overflow-wrap: anywhere;
}
.entry:hover {
  background: var(--hover);
}
.entry[aria-current] {
  background: var(--selected);
}
small,
p {
  font-size: var(--text-s);
  color: var(--muted);
}
</style>
