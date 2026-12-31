<script setup lang="ts">
/**
 * Das Eingabefeld, das mit einer Session verknüpft ist (remote-control/269): Es steht unter jeder Seite außerhalb eines
 * Chats.
 */
import { usePhone } from '../../composables/use-phone'
import { useTargetMessage } from '../../composables/use-target-message'
import type { StoredTarget } from '../../target-store'
import ComposerDock from '../composer/ComposerDock.vue'
import ScreenNotice from '../frame/ScreenNotice.vue'
import TargetHead from './TargetHead.vue'

const props = defineProps<{ session: StoredTarget }>()
const { target } = usePhone()
const { row } = target
const { line, takes, text, written, busy, images, submit, refusal, status, waits, words } = useTargetMessage(
  props.session,
  () => row.value
)
const focused = target.takeFocus()
</script>

<template>
  <ScreenNotice alert :text="refusal" />
  <TargetHead
    :title="session.title"
    :status="status"
    :line="line"
    :opens="!!row"
    releases
    @open="target.open"
    @release="target.release"
  />
  <ComposerDock
    v-model="text"
    :agent-project="row?.projectId"
    at="linked"
    :words="words"
    :ready="takes && written"
    :locked="busy"
    :images="session.kind === 'native' ? images : undefined"
    :images-wait="waits"
    :focused="focused"
    @send="submit"
  />
</template>
