<script setup lang="ts">
/** Der offene Pull Request mit seinen Wegen: zurück und in eine Session dazu. */
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import PullView from './PullView.vue'

const t = useRemoteText()
const { navigation, opened, sessions, backlog, starts, target } = usePhone()
const { shown: linked } = target
const { part } = navigation
const { pull } = opened
const { rows } = sessions
const { starting, problem } = starts
/** Der Vorschlag steht im Eingabefeld des Pull Requests, auch wenn dort gerade eine verknüpfte Session dran war. */
function suggest(pull: string, text: string): void {
  if (linked.value) target.release()
  navigation.suggestStart(pull, text)
}
</script>

<template>
  <PullView
    v-if="pull"
    :key="pull.id"
    :pull="pull"
    :rows="rows"
    :linked="!!linked"
    :tab="part"
    :unfolded="!!navigation.route.value.unfolded"
    :model-value="starts.written(pull.id)"
    :starting="starting"
    :problem="problem"
    @update:tab="navigation.show({ part: $event })"
    @update:unfolded="navigation.unfold"
    @ticket="navigation.openTicket"
    @update:model-value="starts.write(pull.id, $event)"
    @start="starts.start"
    @release="target.release"
    @open="navigation.openSession"
    @map="navigation.openMap"
    @suggest="suggest(pull.id, $event)"
    @ci="backlog.noteCi(pull.id, $event)"
    @handed="backlog.handed"
    @device="navigation.toSettings"
    @back="navigation.closePull(pull.id)"
    @gone="navigation.lost({ tab: 'pulls' }, t.pulls.gone)"
  />
</template>
