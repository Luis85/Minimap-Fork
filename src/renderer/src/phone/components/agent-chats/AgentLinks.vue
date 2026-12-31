<script setup lang="ts">
/** Womit die Sessions dieses Agenten verknüpft sind (remote-control/536), jedes Ziel einmal; ohne eines fehlt der Abschnitt. */
import { computed } from 'vue'
import type { RemoteAgentLink } from '../../../../../shared/remote/about'
import { useAgentLinks } from '../../composables/use-agent-links'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import type { ChatTree } from '../../sessions/tree'
import LinkList from '../sessions/LinkList.vue'

const props = defineProps<{ address: string; trees: readonly ChatTree[] }>()
const { navigation } = usePhone()
const t = useRemoteText()
const rows = computed(() => props.trees.flatMap(({ members }) => members))
const links = useAgentLinks(props.address, rows)
/** Ein Pull Request steht im Backlog; alles andere liest das Handy über die Session, die es trägt. */
function show({ kind, id, session: carrier }: RemoteAgentLink): void {
  const session = rows.value.find((row) => row.id === carrier)
  if (!session) return
  if (kind === 'pull-request') navigation.openPull(session.project, Number(id))
  else navigation.go({ tab: 'chats', session, link: { kind, id } })
}
</script>

<template>
  <section v-if="links.length" :aria-label="t.linked.ofAgent">
    <h3 class="m-0 mt-4 text-base font-semibold">{{ t.linked.ofAgent }}</h3>
    <LinkList :links="links" @open="show" />
  </section>
</template>
