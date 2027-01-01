<script setup lang="ts">
/** Womit die Sessions dieses Agenten verknüpft sind (remote-control/536), jedes Ziel einmal; gibt es keines, fehlt der Abschnitt. */
import { computed } from 'vue'
import type { RemoteAgentLink } from '../../../../../shared/remote/about'
import { useAgentLinks } from '../../composables/use-agent-links'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import type { ChatTree } from '../../sessions/tree'
import LinkList from '../sessions/LinkList.vue'
import StaleNotice from '../ui/StaleNotice.vue'

const props = defineProps<{ address: string; trees: readonly ChatTree[] }>()
const { navigation, sessions } = usePhone()
const t = useRemoteText()
const rows = computed(() => props.trees.flatMap(({ members }) => members))
const { links, failed, load } = useAgentLinks(props.address, rows)
/** Die Session, über die das Handy ein Ziel liest; steht sie in keiner Liste mehr, lässt es sich nicht öffnen. */
const carrierOf = ({ session }: RemoteAgentLink) =>
  [...rows.value, ...(sessions.rows.value ?? [])].find(({ id }) => id === session)
/** Ein Pull Request steht im Backlog; alles andere liest das Handy über die Session, die es trägt. */
function show(link: RemoteAgentLink): void {
  const { kind, id } = link
  const session = carrierOf(link)
  if (!session) return
  if (kind === 'pull-request') navigation.openPull(session.project, Number(id))
  else navigation.go({ tab: 'chats', session, link: { kind, id } })
}
</script>

<template>
  <section v-if="links.length || failed" :aria-label="t.linked.ofAgent">
    <h3 class="m-0 mt-4 text-base font-semibold">{{ t.linked.ofAgent }}</h3>
    <StaleNotice :stale="failed" @retry="load" />
    <LinkList v-if="links.length" :links="links" :reachable="(link) => !!carrierOf(link)" @open="show" />
  </section>
</template>
