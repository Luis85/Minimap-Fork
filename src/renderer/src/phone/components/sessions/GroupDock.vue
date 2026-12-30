<script setup lang="ts">
/** Der untere Rand der Übersicht, solange eine eigene Gruppe ihren Namen bekommt oder gelöscht wird. */
import UButton from '@nuxt/ui/components/Button.vue'
import { ref } from 'vue'
import { GROUP_NAME_LIMIT } from '../../../../../shared/remote/groups'
import type { GroupRefusal } from '../../api/groups'
import type { GroupEditing } from '../../composables/use-groups'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import ConfirmDock from './ConfirmDock.vue'
import NameDock from './NameDock.vue'

const props = defineProps<{ editing: GroupEditing }>()
const emit = defineEmits<{ close: [] }>()
const t = useRemoteText()
const { groups } = usePhone()
const reason = ref<GroupRefusal>()
const underway = ref(false)
/** Fragt nach, bevor die Gruppe verschwindet. */
const removing = ref(false)

async function run(work: () => Promise<GroupRefusal | undefined>): Promise<void> {
  underway.value = true
  reason.value = await work()
  underway.value = false
  removing.value = false
  if (!reason.value) emit('close')
}
const save = (name: string) => run(() => groups.save(name, props.editing))
const remove = () => run(async () => props.editing.group && groups.remove(props.editing.group))
</script>

<template>
  <ConfirmDock
    v-if="removing && editing.group"
    :question="t.groups.ask(editing.group.name)"
    :action="t.groups.remove"
    :locked="underway"
    @confirm="remove"
    @cancel="removing = false"
  />
  <NameDock
    v-else
    :title="editing.group ? t.groups.edit(editing.group.name) : t.groups.create"
    :label="t.groups.name"
    :name="editing.group?.name ?? ''"
    :limit="GROUP_NAME_LIMIT"
    :underway="underway"
    :problem="reason && t.groups.reason[reason]"
    @close="$emit('close')"
    @save="save"
  >
    <UButton
      v-if="editing.group"
      class="flex-1"
      color="error"
      variant="ghost"
      :disabled="underway"
      @click="removing = true"
      >{{ t.groups.remove }}</UButton
    >
  </NameDock>
</template>
