<script setup lang="ts">
import { computed, ref } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { shortHash } from '../../git-bar/commit-labels'
import GitCenterPreview from './GitCenterPreview.vue'
import GitCenterCompare from './GitCenterCompare.vue'

import type { CenterTool } from '../../git-bar/center-tools'

const props = defineProps<{ tool: CenterTool; refs: string[] }>()
defineEmits<{ close: []; history: [path: string, hash: string] }>()
const messages = useMessages()
const c = computed(() => messages.value.gitCenter)
const file = ref('path' in props.tool ? props.tool.path : '')
const blame = ref(false)
const title = computed(() => c.value[props.tool.kind])
</script>
<template>
  <div class="toolbar">
    <strong>{{ title }}</strong>
    <button class="button small" @click="$emit('close')">{{ c.close }}</button>
  </div>
  <GitCenterCompare v-if="tool.kind === 'compare'" :refs="refs" :base="tool.base" :tip="tool.tip" />
  <GitCenterPreview v-else-if="tool.kind === 'ignored'" :query="tool" />
  <template v-else-if="tool.kind === 'tree'">
    <small class="location">{{ shortHash(tool.hash) }} · {{ file }}</small>
    <template v-if="file">
      <div class="toolbar">
        <button
          class="button small"
          @click="
            file = '';
            blame = false
          "
        >
          {{ c.backFiles }}
        </button>
        <button class="button small" :aria-pressed="blame" @click="blame = !blame">
          {{ blame ? c.file : c.blame }}
        </button>
        <button class="button small" @click="$emit('history', file, tool.hash)">{{ c.fileLog }}</button>
      </div>
      <GitCenterPreview
        :query="blame ? { kind: 'blame', hash: tool.hash, path: file } : { kind: 'file', hash: tool.hash, path: file }"
      />
    </template>
    <GitCenterPreview v-else :query="{ kind: 'tree', hash: tool.hash }" @open="file = $event" />
  </template>
  <template v-else>
    <small class="location">{{ tool.path }}</small>
    <div class="versions">
      <section v-if="tool.hash">
        <strong>HEAD · {{ shortHash(tool.hash) }}</strong
        ><GitCenterPreview :query="{ kind: 'file', hash: tool.hash, path: tool.path }" />
      </section>
      <section><strong>{{ c.index }}</strong><GitCenterPreview :query="{ kind: 'index', path: tool.path }" /></section>
      <section>
        <strong>{{ c.files }}</strong><GitCenterPreview :query="{ kind: 'working', path: tool.path }" />
      </section>
    </div>
  </template>
</template>
<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  padding: 6px 12px;
}
.toolbar strong {
  flex: 1;
}
.location {
  padding: 4px 12px;
  user-select: text;
}
.versions {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr));
  grid-auto-rows: minmax(0, 1fr);
  flex: 1;
  min-height: 0;
}
.versions section {
  display: flex;
  flex-direction: column;
  min-height: 0;
  border: 1px solid var(--line);
  min-width: 0;
}
.versions strong {
  padding: 6px 12px;
  font-size: var(--text-s);
}
</style>
