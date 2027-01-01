<script setup lang="ts">
/**
 * Das Eingabefeld der Mindmap (remote-control/308): Es schreibt in die gewählte Session, mit demselben Entwurf wie in ihrem
 * Chat. „Abzweigen“ daneben schaltet um; dann beginnt derselbe Text einen neuen Chat aus ihr.
 */
import { computed, ref, watch } from 'vue'
import { MessageCircle, Split } from '@lucide/vue'
import type { RemoteRow } from '../../../../../shared/remote'
import { useConnection } from '../../composables/use-connection'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import { useTargetMessage } from '../../composables/use-target-message'
import type { useTreeStart } from '../../composables/use-tree-start'
import ComposerDock from '../composer/ComposerDock.vue'
import WayButton from '../composer/WayButton.vue'
import ScreenNotice from '../frame/ScreenNotice.vue'
import TargetHead from '../target/TargetHead.vue'
import BranchSpot from './BranchSpot.vue'

const props = defineProps<{
  session: RemoteRow
  /** Aus diesem Chat kam man in die Mindmap. */
  came: boolean
  begin: ReturnType<typeof useTreeStart>
  starting: boolean
}>()
const emit = defineEmits<{
  open: []
  /** Es gibt sie nicht mehr; weiter geht es bei einem anderen Chat. */
  leave: []
  /** Was am Knoten steht, seit hier etwas gesendet wurde. */
  told: [line: string]
}>()
const t = useRemoteText()
const { device } = useConnection()
const { sessions, navigation } = usePhone()
const { id, kind } = props.session
const { view, fresh, gone, line, takes, text, written, busy, images, submit, refusal, status, waits, words } =
  useTargetMessage(props.session, () => props.session)
const splitting = ref(false)
const splits = computed(() => device.value.start && !gone.value && props.session.projectId !== undefined)
const locked = computed(() => busy.value || props.starting)

const sent = ref(false)
watch([line, sent], () => sent.value && emit('told', line.value), { flush: 'post' })
async function send(): Promise<void> {
  if (splitting.value) return branchOff()
  sent.value = true
  await submit()
}
/** Der neue Chat beginnt am Ende dieser Session; sie bleibt, wie sie ist. */
async function branchOff(): Promise<void> {
  const prompt = text.value
  const order = { branches: [{ session: id }], prompt: prompt.trim() }
  if (await images.handOver((attached) => props.begin(props.session, { ...order, ...attached })))
    sessions.clearDraft(id, prompt)
}

/** Nimmt sie gerade nichts an, steht der Grund in der Zeile darüber und daneben, was weiterhilft. */
const help = computed(() => {
  if (gone.value) return t.value.tree.other
  if (splitting.value || takes.value || !fresh.value) return undefined
  const [request] = view.value?.requests ?? []
  if (request) return request.kind === 'question' ? t.value.reply : t.value.toRequest
  return line.value === t.value.noRight ? t.value.toDevice : t.value.tree.toOpen
})
function helped(): void {
  if (gone.value) emit('leave')
  else if (help.value === t.value.toDevice) navigation.toSettings()
  else emit('open')
}
</script>

<template>
  <ScreenNotice alert :text="refusal" />
  <TargetHead
    :title="session.title"
    :status="status"
    :line="line"
    :opens="!gone"
    :help="help"
    @open="$emit('open')"
    @help="helped"
  />
  <ComposerDock
    v-model="text"
    :agent-project="session.projectId"
    :at="splitting ? 'map-branch' : 'map'"
    :words="splitting ? undefined : words"
    :ready="(splitting ? !gone : takes) && written"
    :locked="locked"
    :images="kind === 'native' ? images : undefined"
    :images-wait="waits && !splitting"
    @send="send"
  >
    <template #way
      ><WayButton
        :icon="MessageCircle"
        :label="came ? t.tree.toChat(session.title) : t.tree.openChat(session.title)"
        @click="$emit('open')"
    /></template>
    <template v-if="splitting" #spot
      ><BranchSpot :text="t.tree.after(session.title)" ends @end="splitting = false"
    /></template>
    <template v-if="splits" #split
      ><WayButton class="split" :icon="Split" :label="t.branchOff" :disabled="locked" @click="splitting = true"
    /></template>
  </ComposerDock>
</template>
