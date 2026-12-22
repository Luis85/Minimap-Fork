<script setup lang="ts">
// Der Reiter „Umgebung“ der Begleitfläche einer nativen Session: wo die Session arbeitet und welche Dateien sie
// angelegt, geändert oder gelöscht hat (native-agent-sessions/57, Clickdummy prototype/umgebung).
import { computed, ref } from 'vue'
import {
  BookMarked,
  Brain,
  File,
  FileMinus,
  FilePlus,
  FileQuestion,
  Folder,
  GitBranch,
  Laptop,
  StickyNote
} from '@lucide/vue'
import type { NativeSnapshot } from '../../../../shared/sessions/native-session'
import { useMessages } from '../../composables/use-i18n'
import { useNativeEnvironment } from '../../composables/use-native-environment'
import { limited } from '../../sessions/native-environment'

const props = defineProps<{ snapshot: NativeSnapshot; cwd?: string | undefined }>()
const messages = useMessages()
const t = computed(() => messages.value.nativeEnvironment)
const { facts, files, memoryFailed, actions } = useNativeEnvironment(props)

const allTrees = ref(false)
const allFiles = ref(false)
const trees = computed(() => limited(facts.value.trees, allTrees.value))
const shownFiles = computed(() => limited(files.value, allFiles.value))
const fileIcons = { added: FilePlus, modified: File, deleted: FileMinus, unavailable: FileQuestion }
const instructionName = computed(() => facts.value.instructions?.split('/').at(-1))
</script>

<template>
  <div class="native-environment">
    <section aria-labelledby="environment-heading">
      <h3 id="environment-heading">{{ t.environment }}</h3>
      <ul>
        <li class="row static"><Laptop :size="15" aria-hidden="true" /><span class="name">{{ t.local }}</span></li>
        <li v-if="facts.folder">
          <button
            type="button"
            class="row"
            data-row="folder"
            :disabled="!actions.canReveal(facts.folder.path)"
            :title="facts.folder.path"
            @click="actions.revealFolder(facts.folder.path)"
          >
            <Folder :size="15" aria-hidden="true" /><span class="name" dir="auto"
              >{{ facts.folder.name }}<span class="parent"> · {{ facts.folder.parent }}</span></span
            >
          </button>
        </li>
        <li v-if="facts.branch">
          <button type="button" class="row" data-row="branch" @click="actions.openBranch()">
            <GitBranch :size="15" aria-hidden="true" /><span class="name" dir="auto">{{ facts.branch }}</span>
          </button>
        </li>
        <li v-if="facts.repository">
          <button
            type="button"
            class="row"
            data-row="repository"
            :title="facts.repository.url"
            @click="actions.openRepository()"
          >
            <BookMarked :size="15" aria-hidden="true" /><span class="name" dir="auto">{{ facts.repository.name }}</span>
          </button>
        </li>
        <li v-for="tree of trees.shown" :key="tree.path">
          <button
            type="button"
            class="row"
            data-row="worktree"
            :disabled="!actions.canReveal(tree.path)"
            :title="tree.branch ?? tree.path"
            @click="actions.revealFolder(tree.path)"
          >
            <Folder :size="15" aria-hidden="true" /><span class="name" dir="auto">{{ tree.name }}</span
            ><span v-if="tree.branch" class="end branch" dir="auto"
              ><GitBranch :size="12" aria-hidden="true" /><span class="cut">{{ tree.branch }}</span></span
            >
          </button>
        </li>
        <li v-if="trees.more">
          <button type="button" class="row more" :aria-expanded="allTrees" @click="allTrees = !allTrees">
            {{ allTrees ? t.less : t.more(trees.more) }}
          </button>
        </li>
        <li v-if="facts.instructions !== undefined">
          <button
            v-if="facts.instructions"
            type="button"
            class="row"
            data-row="instructions"
            @click="actions.openInstructions()"
          >
            <StickyNote :size="15" aria-hidden="true" /><span class="name">{{ t.instructions }}</span
            ><span class="end" dir="auto">{{ instructionName }}</span>
          </button>
          <div v-else class="row static">
            <StickyNote :size="15" aria-hidden="true" /><span class="name">{{ t.instructions }}</span>
            <button type="button" class="button quiet add" @click="actions.addInstructions()">{{ t.add }}</button>
          </div>
        </li>
        <li v-if="facts.memory">
          <button type="button" class="row" data-row="memory" @click="actions.openMemory()">
            <Brain :size="15" aria-hidden="true" /><span class="name">{{ t.memory }}</span
            ><span v-if="memoryFailed" class="end" role="status">{{ t.unopened }}</span>
          </button>
        </li>
      </ul>
    </section>

    <section v-if="files.length" aria-labelledby="files-heading">
      <h3 id="files-heading">{{ t.files }}</h3>
      <ul>
        <li v-for="file of shownFiles.shown" :key="file.entry">
          <button
            type="button"
            class="row file"
            :data-state="file.state"
            :disabled="!file.open"
            :title="file.entry"
            @click="actions.openProduced(file)"
          >
            <component :is="fileIcons[file.state]" :size="15" aria-hidden="true" />
            <span class="name" dir="auto"
              >{{ file.name }}<span v-if="file.folder" class="parent"> · {{ file.folder }}</span></span
            >
            <span class="end">{{ messages.nativeChanges.state[file.state] }}</span>
            <span class="end count">+{{ file.added }} −{{ file.removed }}</span>
          </button>
        </li>
        <li v-if="shownFiles.more">
          <button type="button" class="row more" :aria-expanded="allFiles" @click="allFiles = !allFiles">
            {{ allFiles ? t.less : t.more(shownFiles.more) }}
          </button>
        </li>
        <li>
          <button type="button" class="row more" data-row="review" @click="actions.review()">
            {{ messages.nativeChanges.open }}
          </button>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.native-environment {
  container: environment / inline-size;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 12px 8px;
  overflow: auto;
  min-height: 0;
  flex: 1;
}
section + section {
  border-top: 1px solid var(--line);
  padding-top: 14px;
}
h3 {
  margin: 0 8px 6px;
  font-size: var(--text-s);
  font-weight: 500;
  color: var(--muted);
}
ul {
  list-style: none;
  margin: 0;
  padding: 0;
}
.row {
  display: flex;
  align-items: center;
  gap: 10px;
  box-sizing: border-box;
  width: 100%;
  height: 32px;
  line-height: 1.2;
  padding: 4px 8px;
  border: 0;
  border-radius: var(--radius-s);
  background: none;
  color: var(--text);
  font: inherit;
  font-size: var(--text-m);
  text-align: start;
}
button.row {
  cursor: pointer;
}
button.row:hover {
  background: var(--hover);
}
.row > svg {
  flex: none;
  color: var(--muted);
}
.name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.parent,
.end {
  color: var(--muted);
}
.end {
  flex: none;
  max-width: 40%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--text-s);
}
.more {
  color: var(--muted);
  padding-inline-start: 8px;
}
.add {
  min-height: 0;
  height: 24px;
  font-size: var(--text-s);
}
.branch {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  max-width: 50%;
  min-width: 0;
}
.branch svg {
  flex: none;
}
.cut {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}
@container environment (max-width: 420px) {
  .count {
    display: none;
  }
}
.count {
  font-variant-numeric: tabular-nums;
  min-width: 56px;
  text-align: end;
}
button.row:disabled {
  cursor: default;
}
button.row:disabled:hover {
  background: none;
}
.file[data-state='deleted'] .name {
  color: var(--muted);
  text-decoration: line-through;
}
</style>
