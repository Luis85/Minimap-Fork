<script setup lang="ts">
/**
 * Das Eingabefeld, das mit einer Session verknüpft ist (remote-control/269): Es steht unter jeder Seite außerhalb eines
 * Chats und schickt auf demselben Weg wie der offene Chat. Der Text gehört der Session; ein anderes Ziel bekommt ihn nie.
 */
import { computed, ref, watch } from 'vue'
import { useConnection } from '../../composables/use-connection'
import { useImages } from '../../composables/use-images'
import { usePhone } from '../../composables/use-phone'
import { useRefusal } from '../../composables/use-refusal'
import { useRemoteText } from '../../composables/use-remote-text'
import { useSession } from '../../composables/use-session'
import { takesMessage, targetLine } from '../../sessions/target-line'
import type { StoredTarget } from '../../target-store'
import PhoneComposer from '../composer/PhoneComposer.vue'
import ScreenDock from '../frame/ScreenDock.vue'
import ScreenNotice from '../frame/ScreenNotice.vue'
import TargetHead from './TargetHead.vue'

const props = defineProps<{ session: StoredTarget }>()
const t = useRemoteText()
const { online } = useConnection()
const { target, sessions } = usePhone()
const { row } = target
const { id, kind } = props.session
const gone = ref(false)
const { view, fresh, history, busy, refused, sending, handing, prompt } = useSession(
  id,
  () => (gone.value = true),
  () => true
)
// Aus dem Archiv zurück: Der Rechner kennt sie wieder.
watch(view, () => (gone.value = false))
const refusal = useRefusal(() => undefined, refused)
const line = computed(() =>
  targetLine(
    {
      ...{ kind, row: row.value, view: view.value, history: history.value, gone: gone.value },
      sending: sending.value?.text
    },
    t.value
  )
)
const takes = computed(() => fresh.value && !gone.value && !!view.value && takesMessage(kind, view.value))
/** Unterwegs ist das Feld leer; schlägt es fehl, steht der Text wieder da. */
const text = computed({
  get: () => (handing.value ? '' : sessions.draftOf(id)),
  set: (value) => sessions.drafts.set(id, value)
})
const images = useImages(
  () => id,
  () => view.value?.images,
  () => handing.value,
  () => ({ session: id })
)
const focused = target.takeFocus()

async function submit(): Promise<void> {
  const sent = sessions.draftOf(id)
  if (await images.handOver((attached, lost) => prompt(sent, attached, lost))) sessions.clearDraft(id, sent)
}
</script>

<template>
  <ScreenNotice alert :text="refusal" />
  <TargetHead
    :title="session.title"
    :status="gone ? undefined : (view?.status ?? row?.status)"
    :line="line"
    :opens="!!row"
    @open="target.open"
    @release="target.release"
  />
  <ScreenDock>
    <PhoneComposer
      v-model="text"
      :label="t.placeholder"
      :placeholder="view?.status === 'running' && takes ? t.followUp : t.placeholder"
      :ready="takes && online && !!text.trim()"
      :locked="busy"
      :images="kind === 'native' ? images : undefined"
      :images-wait="view?.status === 'running' && !view.queues"
      :focused="focused"
      rests
      @send="submit"
    />
  </ScreenDock>
</template>
