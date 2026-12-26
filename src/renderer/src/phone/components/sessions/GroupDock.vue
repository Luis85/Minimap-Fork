<script setup lang="ts">
/** Der untere Rand der Übersicht, solange eine eigene Gruppe ihren Namen bekommt oder gelöscht wird. */
import { onMounted, ref, useTemplateRef } from 'vue'
import { GROUP_NAME_LIMIT } from '../../../../../shared/remote/groups'
import type { GroupRefusal } from '../../api/groups'
import type { GroupEditing } from '../../composables/use-groups'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import ScreenDock from '../frame/ScreenDock.vue'
import ConfirmDock from './ConfirmDock.vue'

const props = defineProps<{ editing: GroupEditing }>()
const emit = defineEmits<{ close: [] }>()
const t = useRemoteText()
const { groups } = usePhone()
const name = ref(props.editing.group?.name ?? '')
const reason = ref<GroupRefusal>()
const underway = ref(false)
/** Fragt nach, bevor die Gruppe verschwindet. */
const removing = ref(false)
const field = useTemplateRef('field')
onMounted(() => field.value?.focus({ preventScroll: true }))

async function run(work: () => Promise<GroupRefusal | undefined>): Promise<void> {
  if (underway.value) return
  underway.value = true
  reason.value = await work()
  underway.value = false
  removing.value = false
  if (!reason.value) emit('close')
}
const save = () => run(() => groups.save(name.value, props.editing))
const remove = () => run(async () => props.editing.group && groups.remove(props.editing.group))
/** In einer Eingabehilfe (IME) schließt die Eingabetaste nur das Wort ab. */
const enter = (event: KeyboardEvent): void => void (event.isComposing || save())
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
  <ScreenDock
    v-else
    choice
    role="group"
    :aria-label="editing.group ? t.groups.edit(editing.group.name) : t.groups.create"
  >
    <p v-if="reason" class="bad" role="alert">{{ t.groups.reason[reason] }}</p>
    <input
      ref="field"
      v-model="name"
      type="text"
      enterkeyhint="done"
      autocomplete="off"
      :aria-label="t.groups.name"
      :placeholder="t.groups.name"
      :maxlength="GROUP_NAME_LIMIT"
      @keydown.enter.prevent="enter"
    />
    <button type="button" class="button" @click="$emit('close')">{{ t.cancel }}</button>
    <button v-if="editing.group" type="button" class="button" :disabled="underway" @click="removing = true">
      {{ t.groups.remove }}
    </button>
    <button type="button" class="button primary" :aria-busy="underway" :disabled="underway" @click="save">
      {{ t.groups.save }}
    </button>
  </ScreenDock>
</template>

<style scoped>
input {
  flex: 1 1 100%;
  box-sizing: border-box;
  min-width: 0;
}
</style>
