<script setup lang="ts">
/** Was sich aus der Übersicht heraus an einer Session tun lässt, ohne sie zu öffnen (remote-control/285): umbenennen und ihre Umgebung ansehen. */
import { computed, onMounted, ref } from 'vue'
import { MAX_NAME } from '../../../../../shared/contract/values'
import type { RemoteRow } from '../../../../../shared/remote'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import { useRowSession } from '../../composables/use-row-session'
import { pullNumber } from '../../pulls/pull-words'
import { stateWord } from '../../sessions/row-words'
import type { RowPart } from '../../sessions/session-groups'
import { treeOf } from '../../sessions/tree'
import BottomSheet from '../frame/BottomSheet.vue'
import LoadingState from '../ui/LoadingState.vue'
import ChatSheet from './ChatSheet.vue'
import NameDock from './NameDock.vue'

const props = defineProps<{ row: RemoteRow; part: Exclude<RowPart, 'agent'> }>()
const emit = defineEmits<{ close: [] }>()
const t = useRemoteText()
const { navigation, sessions } = usePhone()
const { rows } = sessions
const { view, failed, refresh, locked, problem, rename, unlink } = useRowSession(props.row.id, () => emit('close'))
const mapped = computed(() => (treeOf(rows.value ?? [], props.row.id)?.members.length ?? 0) > 1)
/** Das Feld kommt erst ins offene Blatt; vorher nähme es den Fokus nicht an. */
const ready = ref(false)
onMounted(() => (ready.value = true))

async function save(name: string): Promise<void> {
  if (!(await rename(name))) return
  await sessions.refresh()
  emit('close')
}
</script>

<template>
  <BottomSheet v-if="part === 'name'" :title="t.rename" :note="row.title" @close="$emit('close')">
    <p v-if="problem" class="m-0 px-4 py-1 text-error" role="alert">{{ problem }}</p>
    <NameDock
      v-if="ready"
      :title="t.rename"
      :label="t.chatName"
      :name="row.title"
      :limit="MAX_NAME"
      :underway="locked"
      @close="$emit('close')"
      @save="save"
    />
  </BottomSheet>
  <ChatSheet
    v-else
    first="setup"
    :session="row"
    :status="view?.status ?? row.status"
    :word="stateWord(row, t)"
    :view="view"
    :pull="row.pull && pullNumber(row.pull)"
    :problem="problem"
    :unlink="unlink"
    :locked="locked"
    :creatable="false"
    :mapped="mapped"
    @open="navigation.openPull(row.project, $event.number, $event)"
    @map="navigation.openMap(row)"
    @events="navigation.go({ tab: 'chats', session: row, menu: 'events' })"
    @close="$emit('close')"
  >
    <template v-if="!view" #default
      ><LoadingState :text="t.waits.details" form="rows" :failed="failed" @retry="refresh"
    /></template>
  </ChatSheet>
</template>
