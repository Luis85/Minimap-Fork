<script setup lang="ts">
/** Worin eine neue Session beginnt: das Projekt, zur Wahl oder fest, und der Pull Request, zu dem sie gehört. */
import { computed } from 'vue'
import type { RemoteProject } from '../../../../shared/remote'
import type { RemotePull } from '../../../../shared/remote-pulls'
import { useRemoteText } from '../composables/use-remote-text'

const props = defineProps<{
  /** Leer, solange keines zur Wahl steht. */
  projects: RemoteProject[]
  project: string
  /** Das Projekt der Session oder des Pull Requests, von dem das Formular ausgeht. */
  fixed: boolean
  pull?: Pick<RemotePull, 'number' | 'title'> | undefined
}>()
defineEmits<{ choose: [project: string] }>()
const t = useRemoteText()
const pullName = computed(() => {
  const { number, title } = props.pull ?? {}
  return number === undefined ? title : `#${number} ${title}`
})
const valueOf = (event: Event): string => (event.target instanceof HTMLSelectElement ? event.target.value : '')
</script>

<template>
  <label v-if="projects.length" class="field"
    ><span>{{ t.project }}</span
    ><select :value="project" :disabled="fixed" @change="$emit('choose', valueOf($event))">
      <option v-for="item in projects" :key="item.id" :value="item.id">{{ item.name }}</option>
    </select>
  </label>
  <div v-if="pull" class="field">
    <span>{{ t.pulls.one }}</span>
    <p>{{ pullName }}</p>
  </div>
</template>

<style scoped>
p {
  margin: 0;
  color: var(--muted);
  overflow-wrap: anywhere;
}
</style>
