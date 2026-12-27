<script setup lang="ts">
/** Ein Text des Berichts. Ein Ticket oder Pull Request, das der Rechner im Projekt fand, öffnet ein Tipp; alles andere bleibt Text. */
import { computed } from 'vue'
import { linkParts } from '../../../../../shared/interactions/report-links'
import type { RemotePageLink } from '../../../../../shared/remote/pages'
import { usePageLinks } from '../../composables/use-pages'
import { usePhone } from '../../composables/use-phone'
import PageLink from './PageLink.vue'

const props = defineProps<{ text: string }>()
const { navigation } = usePhone()
const links = usePageLinks()
const parts = computed(() =>
  linkParts(props.text).map(({ text, link }) => ({
    text,
    to: link && Object.hasOwn(links.value, text) ? links.value[text] : undefined
  }))
)
function open(to: RemotePageLink): void {
  if (to.kind === 'ticket') navigation.openTicket(to.ticket)
  else navigation.openPull(to.pull.project, to.pull.number, to.pull)
}
</script>

<template>
  <span class="page-text"
    ><template v-for="(part, index) in parts" :key="index"
      ><PageLink v-if="part.to" :text="part.text" :to="part.to" @open="open(part.to)" /><template v-else>{{
        part.text
      }}</template></template
    ></span
  >
</template>

<style scoped>
.page-text {
  overflow-wrap: anywhere;
  white-space: pre-line;
}
</style>
