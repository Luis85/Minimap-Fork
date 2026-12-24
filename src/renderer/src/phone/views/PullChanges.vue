<script setup lang="ts">
/** Die geänderten Dateien; jede klappt ihren Diff auf. Was fehlt oder gekürzt ist, steht an der Datei. */
import { computed, ref } from 'vue'
import type { PrFileView } from '../../../../shared/pull-request-view'
import type { RemotePullView } from '../../../../shared/remote-pulls'
import { diffLinesOf } from '../../../../shared/git/diff-lines'
import AppIcon from '../../components/ui/AppIcon.vue'
import DiffTable from '../../components/ui/DiffTable.vue'
import { usePrMessages } from '../../composables/use-pr-messages'
import { useRemoteText } from '../composables/use-remote-text'

const props = defineProps<{ files: RemotePullView['view']['files'] }>()
const t = useRemoteText()
const messages = usePrMessages()
const items = computed(() => props.files?.items ?? [])
const opened = ref(new Set(items.value.slice(0, 1).map(({ path }) => path)))
function toggle(path: string): void {
  if (!opened.value.delete(path)) opened.value.add(path)
}
function gapWord({ gap, patch }: PrFileView): string | undefined {
  if (gap) return t.value.pulls.gap[gap]
  return patch ? undefined : t.value.pulls.gap.same
}
</script>

<template>
  <p v-if="!files" class="empty">{{ t.pulls.noDiff }}</p>
  <p v-else-if="!files.total" class="empty">{{ messages.pullRequests.emptyDiff }}</p>
  <template v-else>
    <p class="quiet sum">{{ t.pulls.files(files.total) }} · +{{ files.added }} −{{ files.removed }}</p>
    <section v-for="file in items" :key="file.path" class="file">
      <component
        :is="file.patch ? 'button' : 'div'"
        class="head"
        :type="file.patch ? 'button' : undefined"
        :aria-expanded="file.patch ? opened.has(file.path) : undefined"
        @click="file.patch && toggle(file.path)"
      >
        <AppIcon v-if="file.patch" :name="opened.has(file.path) ? 'down' : 'right'" />
        <span class="path">{{ file.path }}<small v-if="gapWord(file)">{{ gapWord(file) }}</small></span>
        <span class="quiet">+{{ file.added }} −{{ file.removed }}</span>
      </component>
      <div v-if="file.patch && opened.has(file.path)" class="patch">
        <DiffTable :view="diffLinesOf(file.patch)" :sides="['new']" wrap />
      </div>
    </section>
    <p v-if="files.total > items.length" class="quiet sum">{{ t.pulls.first(items.length, files.total) }}</p>
  </template>
</template>

<style scoped>
.quiet {
  flex: none;
  color: var(--muted);
  font-size: var(--text-m);
  font-variant-numeric: tabular-nums;
}

.sum {
  margin: 14px 0 6px;
}

.file {
  border-top: 1px solid var(--line);
}

.head {
  display: flex;
  align-items: center;
  gap: 6px;
  box-sizing: border-box;
  width: 100%;
  min-height: 48px;
  padding: 6px 0;
  color: inherit;
  text-align: left;
  background: transparent;
  border: 0;
}

button.head {
  cursor: pointer;
}

/* Bündig mit den Pfaden, vor denen ein Pfeil steht. */
div.head {
  padding-left: 26px;
}

.path {
  flex: 1;
  min-width: 0;
  font: var(--text-m) / 1.4 var(--mono);
  overflow-wrap: anywhere;
}

small {
  display: block;
  color: var(--muted);
  font: var(--text-m) / 1.4 var(--sans);
}

.patch {
  margin: 0 -16px 12px;
  padding: 6px 0;
  font: var(--text-s) / 1.6 var(--mono);
  background: var(--inset);
}
</style>
