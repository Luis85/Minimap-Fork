<script setup lang="ts">
/** Womit der Chat verknüpft ist (remote-control/238): öffnen, was es noch gibt, und jede Verknüpfung einzeln lösen. */
import UButton from '@nuxt/ui/components/Button.vue'
import { X } from '@lucide/vue'
import { useTemplateRef } from 'vue'
import type { ChatLink, LinkRef } from '../../../../../shared/sessions/chat-links'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import SheetGroup from '../ui/SheetGroup.vue'
import LinkList from './LinkList.vue'

const props = defineProps<{
  links: readonly ChatLink[]
  /** Der Name seines Projekts. */
  project: string
  /** Dieses Gerät darf Verknüpfungen lösen. */
  control: boolean
  locked: boolean
  release: (link: ChatLink) => Promise<boolean>
}>()
const t = useRemoteText()
const { navigation } = usePhone()
/** Ein Pull Request steht im Backlog, alles andere liest das Handy hier. */
function show({ kind, id }: LinkRef): void {
  if (kind === 'pull-request') navigation.openPull(props.project, Number(id))
  else navigation.openLink({ kind, id })
}
const section = useTemplateRef<{ $el: HTMLElement }>('section')
/** Mit der Zeile geht ihr Knopf; der Fokus bleibt im Abschnitt. */
async function remove(link: ChatLink): Promise<void> {
  if (await props.release(link)) section.value?.$el.focus({ preventScroll: true })
}
</script>

<template>
  <SheetGroup ref="section" class="outline-none" tabindex="-1" :title="t.linked.title">
    <LinkList v-slot="{ link, label }" :links="links" @open="show">
      <UButton
        v-if="control"
        color="neutral"
        variant="ghost"
        :aria-label="t.linked.release(label)"
        :disabled="locked"
        @click="remove(link)"
      >
        <X :size="18" aria-hidden="true" />
      </UButton>
    </LinkList>
  </SheetGroup>
</template>
