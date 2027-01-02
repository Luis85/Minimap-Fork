<script setup lang="ts">
/** Unter einer Idee, was mit ihrem Entwurf als Nächstes geht: den Draft-PR anlegen und ihn an den Autopiloten übergeben. */
import type { useIdeaDraft } from '../../composables/use-idea-draft'
import HandoverBar from './HandoverBar.vue'
import PublishBar from './PublishBar.vue'

const props = defineProps<{
  idea: ReturnType<typeof useIdeaDraft>
  /** Der nächste Schritt; steht schon eine Nachricht da, ist es das Senden. */
  main: boolean
  /** Der Agent arbeitet oder fragt gerade. */
  busy: boolean
}>()
defineEmits<{ device: [] }>()
const { publication, number, publishes, pull, readPulls, unpublishable, handable } = props.idea
const { allowed, place, running, problem } = publication
</script>

<template>
  <PublishBar
    v-if="publishes"
    :allowed="allowed"
    :place="place"
    :exists="!!number"
    :running="running"
    :problem="problem"
    :locked="unpublishable"
    :main="main"
    @publish="publication.publish"
    @load="publication.load"
    @device="$emit('device')"
  />
  <HandoverBar
    v-if="handable"
    :draft="handable"
    :pull="pull"
    :busy="busy"
    :main="main"
    :changed="readPulls"
    @device="$emit('device')"
  />
</template>
