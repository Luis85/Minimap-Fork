<script setup lang="ts">
// Abschnitt „Umgebung“ des gleichnamigen Reiters: Lokal, Ordner, Branch, Repository, übrige Worktrees, Anweisungen
// und Gedächtnis; ohne Git entfallen Branch, Repository und Worktrees (native-agent-sessions/57).
import { computed, ref, useId } from 'vue'
import { BookMarked, Brain, Folder, GitBranch, Laptop, StickyNote } from '@lucide/vue'
import { useMessages } from '../../composables/use-i18n'
import type { NativeEnvironmentView } from '../../composables/use-native-environment'
import { limited } from '../../sessions/native-environment'
import NativeEnvironmentMore from './NativeEnvironmentMore.vue'

const props = defineProps<{
  facts: NativeEnvironmentView['facts']['value']
  memoryFailed: boolean
  actions: NativeEnvironmentView['actions']
}>()
const messages = useMessages()
const t = computed(() => messages.value.nativeEnvironment)
const heading = useId()
const allTrees = ref(false)
const trees = computed(() => limited(props.facts.trees, allTrees.value))
const instructionName = computed(() => props.facts.instructions?.split('/').at(-1))
</script>

<template>
  <section :aria-labelledby="heading">
    <h3 :id="heading">{{ t.environment }}</h3>
    <ul>
      <li class="row static">
        <Laptop :size="15" aria-hidden="true" /><span class="name truncate">{{ t.local }}</span>
      </li>
      <li v-if="facts.folder">
        <button
          type="button"
          class="row"
          data-row="folder"
          :disabled="!actions.canReveal(facts.folder.path)"
          :title="facts.folder.path"
          @click="actions.revealFolder(facts.folder.path)"
        >
          <Folder :size="15" aria-hidden="true" /><span class="name truncate" dir="auto"
            >{{ facts.folder.name }}<span class="parent"> · {{ facts.folder.parent }}</span></span
          >
        </button>
      </li>
      <li v-if="facts.branch">
        <button type="button" class="row" data-row="branch" @click="actions.openBranch()">
          <GitBranch :size="15" aria-hidden="true" /><span class="name truncate" dir="auto">{{ facts.branch }}</span>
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
          <BookMarked :size="15" aria-hidden="true" /><span class="name truncate" dir="auto">{{
            facts.repository.name
          }}</span>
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
          <Folder :size="15" aria-hidden="true" /><span class="name truncate" dir="auto">{{ tree.name }}</span
          ><span v-if="tree.branch" class="end truncate branch" dir="auto"
            ><GitBranch :size="12" aria-hidden="true" /><span class="truncate">{{ tree.branch }}</span></span
          >
        </button>
      </li>
      <NativeEnvironmentMore v-if="trees.more" v-model="allTrees" :more="trees.more" />
      <li v-if="facts.instructions">
        <button type="button" class="row" data-row="instructions" @click="actions.openInstructions()">
          <StickyNote :size="15" aria-hidden="true" /><span class="name truncate">{{ t.instructions }}</span
          ><span class="end truncate" dir="auto">{{ instructionName }}</span>
        </button>
      </li>
      <li v-else-if="facts.instructions === null" class="row static">
        <StickyNote :size="15" aria-hidden="true" /><span class="name truncate">{{ t.instructions }}</span>
        <button type="button" class="button quiet small" data-action="add" @click="actions.addInstructions()">
          {{ t.add }}
        </button>
      </li>
      <li v-else-if="facts.instructionsOutside">
        <button type="button" class="row" data-row="instructions" disabled>
          <StickyNote :size="15" aria-hidden="true" /><span class="name truncate">{{ t.instructions }}</span>
        </button>
      </li>
      <li v-if="facts.memory">
        <button type="button" class="row" data-row="memory" @click="actions.openMemory()">
          <Brain :size="15" aria-hidden="true" /><span class="name truncate">{{ t.memory }}</span
          ><span v-if="memoryFailed" class="end truncate" role="status">{{ t.unopened }}</span>
        </button>
      </li>
    </ul>
  </section>
</template>

<style scoped src="./native-environment.css"></style>
<style scoped>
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
.branch > .truncate {
  min-width: 0;
}
</style>
