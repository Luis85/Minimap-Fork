<script setup lang="ts">
/** Ein Check als Zeile: was ihm fehlt, sonst wie der letzte Lauf endete und wie lange er dauerte. */
import { ListChecks } from '@lucide/vue'
import { computed } from 'vue'
import type { RemoteCheck } from '../../../../../shared/remote/checks'
import { usePrMessages } from '../../../composables/use-pr-messages'
import { durationWord } from '../../../costs/format'
import { checkKey, waitsForYou } from '../../checks/check-rows'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import { neverRunLook, runLooks, unapprovedLook } from '../../state-looks'
import RowButton from '../ui/RowButton.vue'
import StateWord from '../ui/StateWord.vue'

const props = defineProps<{ project: string; check: RemoteCheck }>()
const t = useRemoteText()
const messages = usePrMessages()
const { navigation } = usePhone()
const place = computed(() => ({ project: props.project, name: props.check.name }))
const last = computed(() => props.check.runs[0])
const state = computed(() => {
  const { check } = props
  // Ein Ergebnis hat es nur an einer Arbeit.
  if (check.document) return { look: neverRunLook, text: t.value.checks.document.row }
  if (check.asks.length) return { look: runLooks.held, text: t.value.checks.judge.waits }
  if (waitsForYou(check)) {
    const { approval } = check
    const text = approval === 'missing' || approval === 'changed' ? t.value.checks[approval] : t.value.checks.paused
    return { look: unapprovedLook, text }
  }
  if (!last.value) return { look: neverRunLook, text: t.value.checks.never }
  return { look: runLooks[last.value.state], text: messages.value.prChecks.local.states[last.value.state] }
})
const duration = computed(() => {
  if (
    waitsForYou(props.check) ||
    props.check.confirm ||
    props.check.document ||
    !last.value ||
    last.value.state === 'running'
  )
    return ''
  return durationWord(last.value.durationMs)
})
</script>

<template>
  <RowButton :title="check.title" :icon="ListChecks" :row="checkKey(place)" @click="navigation.openCheck(place)">
    <StateWord :look="state.look" :text="state.text" />
    <span v-if="duration">{{ duration }}</span>
    <span v-if="check.required">{{ messages.prChecks.required }}</span>
  </RowButton>
</template>
