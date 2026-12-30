<script setup lang="ts">
/** Wo eine neue Idee entsteht: Projekt und Ordner, über dem Eingabefeld. */
import { Folder, GitBranch } from '@lucide/vue'
import { computed } from 'vue'
import type { RemoteProject } from '../../../../../shared/remote'
import { useRemoteText } from '../../composables/use-remote-text'
import ComposerChoice from '../composer/ComposerChoice.vue'
import type { StartChoice } from '../../start/start-choice'

const props = defineProps<{
  /** Leer, solange keines zur Wahl steht. */
  projects: RemoteProject[]
  project: string
  /** Der Name des in der Seite gewählten Projekts; ohne steht das hier gewählte immer beim Namen. */
  named?: string | undefined
  /** Ob sich hier ein neuer Worktree anlegen lässt, und einer für eine Idee. */
  worktree?: boolean
  drafts?: boolean
  /** Im Arbeitsordner arbeitet schon jemand. */
  shared?: boolean
  folder: StartChoice['folder'] | undefined
  /** Erst steht das Projekt fest, dann der Ordner darin. */
  unsettled?: boolean
}>()
const emit = defineEmits<{ choose: [project: string]; pick: [part: Pick<StartChoice, 'folder'>] }>()
const t = useRemoteText()
const projectName = computed(() => props.projects.find(({ id }) => id === props.project)?.name ?? '')
const mainWord = computed(() => (props.shared ? t.value.sharedFolder(t.value.folders.main) : t.value.folders.main))
const pickFolder = (value: string): void =>
  emit('pick', { folder: value === 'worktree' || value === 'idea' ? value : 'main' })
</script>

<template>
  <ComposerChoice
    v-if="projects.length"
    :label="t.project"
    :value="project"
    :shown="projectName"
    :differs="projectName !== named"
    @pick="$emit('choose', $event)"
  >
    <template #icon><Folder aria-hidden="true" /></template>
    <option v-for="item in projects" :key="item.id" :value="item.id">{{ item.name }}</option>
  </ComposerChoice>
  <ComposerChoice
    v-if="folder"
    :label="t.folder"
    :value="folder"
    :shown="folder === 'main' ? mainWord : t.folders[folder]"
    :differs="folder !== 'idea'"
    :disabled="unsettled"
    @pick="pickFolder"
  >
    <template #icon><GitBranch aria-hidden="true" /></template>
    <option value="main">{{ mainWord }}</option>
    <option v-if="worktree" value="worktree">{{ t.folders.worktree }}</option>
    <option v-if="drafts" value="idea">{{ t.folders.idea }}</option>
  </ComposerChoice>
</template>
