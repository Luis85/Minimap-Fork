<script setup lang="ts">
/** Die offenen Gruppen eines Projekts (checks/25): anlegen und ändern. Gefüllt werden sie an jeder Arbeit. */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed, ref } from 'vue'
import type { OpenGroupRow } from '../../../../../shared/pr-checks'
import { saveCheckGroup, type GroupNotSaved } from '../../api/checks'
import { useConnection } from '../../composables/use-connection'
import { useRemoteText } from '../../composables/use-remote-text'
import GroupTitle from '../ui/GroupTitle.vue'
import CheckGroupForm from './CheckGroupForm.vue'
import CheckGroupRow from './CheckGroupRow.vue'

const props = defineProps<{ project: string; groups: OpenGroupRow[] }>()
const emit = defineEmits<{ changed: [] }>()
const t = useRemoteText()
const words = computed(() => t.value.checks.groups)
const { online, device, send } = useConnection()
/** Das offene Formular; ohne `group` für eine neue. */
const form = ref<{ group?: OpenGroupRow }>()
const busy = ref(false)
const problem = ref<GroupNotSaved>()
const said = ref('')

function show(group?: OpenGroupRow): void {
  problem.value = undefined
  said.value = ''
  form.value = { ...(group && { group }) }
}
async function save(fields: { title: string; required: boolean }): Promise<void> {
  if (busy.value) return
  busy.value = true
  problem.value = undefined
  const { name, revision } = form.value?.group ?? {}
  const at = name !== undefined && revision !== undefined && { name, revision }
  const refused = await saveCheckGroup(send, { project: props.project, ...fields, ...at })
  busy.value = false
  if (refused) problem.value = refused
  else {
    form.value = undefined
    said.value = words.value.saved(fields.title)
  }
  // Auch nach einem Nein: Die Liste zeigt dann, was am Rechner wirklich gilt.
  emit('changed')
}
</script>

<template>
  <section v-if="groups.length || device.control" data-slot="groups">
    <GroupTitle>{{ words.title }}</GroupTitle>
    <CheckGroupRow
      v-for="group in groups"
      :key="group.name"
      :group="group"
      :fixed="!device.control"
      :locked="!online"
      @change="show(group)"
    />
    <p v-if="said" class="m-0 px-3 py-2 text-sm" role="status">{{ said }}</p>
    <div v-if="device.control" class="px-3 py-2">
      <UButton color="neutral" variant="outline" :disabled="!online" @click="show()">{{ words.add }}</UButton>
    </div>
    <CheckGroupForm
      v-if="form"
      :group="form.group"
      :locked="busy || !online"
      :problem="problem && words.refused[problem]"
      @close="form = undefined"
      @save="save"
    />
  </section>
</template>
