<script setup lang="ts">
/** Womit der Chat verknüpft ist (remote-control/238): öffnen, was es noch gibt, und jede Verknüpfung lösen. */
import UButton from '@nuxt/ui/components/Button.vue'
import { X } from '@lucide/vue'
import { computed, useTemplateRef } from 'vue'
import { linkKey, linkName, type ChatLink } from '../../../../../shared/sessions/chat-links'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'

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
const isNumber = (id: string) => /^\d+$/.test(id)
const rows = computed(() =>
  props.links.map((link) => {
    const { kind, id, title, state, was, by } = link
    const words = t.value.linked
    const pull = kind === 'pull-request'
    return {
      link,
      key: linkKey(link),
      name: linkName(words.kinds[kind], link, title),
      title,
      notes: [state && words.states[state], was && words.was(was), by === 'agent' && words.byAgent]
        .filter(Boolean)
        .join(' · '),
      // Ein Pull Request ohne Nummer steht noch in keinem Backlog.
      opens: state !== 'gone' && (!pull || isNumber(id))
    }
  })
)
/** Ein Pull Request steht im Backlog, alles andere liest das Handy hier. */
function show({ kind, id }: ChatLink): void {
  if (kind === 'pull-request') navigation.openPull(props.project, Number(id))
  else navigation.openLink({ kind, id })
}
const section = useTemplateRef<HTMLElement>('section')
/** Mit der Zeile geht ihr Knopf; der Fokus bleibt im Abschnitt. */
async function remove(link: ChatLink): Promise<void> {
  if (await props.release(link)) section.value?.focus({ preventScroll: true })
}
</script>

<template>
  <section ref="section" tabindex="-1" :aria-label="t.linked.title">
    <h3>{{ t.linked.title }}</h3>
    <ul>
      <li v-for="row in rows" :key="row.key">
        <component
          :is="row.opens ? 'button' : 'span'"
          class="target"
          :type="row.opens ? 'button' : undefined"
          @click="row.opens && show(row.link)"
        >
          <span class="name">{{ row.name }}</span>
          <span v-if="row.title">{{ row.title }}</span>
          <small v-if="row.notes">{{ row.notes }}</small>
        </component>
        <UButton
          v-if="control"
          color="neutral"
          variant="ghost"
          :aria-label="t.linked.release(row.name)"
          :disabled="locked"
          @click="remove(row.link)"
        >
          <X :size="18" aria-hidden="true" />
        </UButton>
      </li>
    </ul>
  </section>
</template>

<style scoped>
section {
  padding: 10px 0;
  border-top: 1px solid var(--line);
  outline: none;
}

h3 {
  margin: 0;
  color: var(--muted);
  font-size: var(--text-s);
  font-weight: 500;
}

ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

li {
  display: flex;
  align-items: center;
  gap: 8px;
}

li > button:last-child:not(:first-child) {
  flex: none;
  width: 44px;
  min-height: 44px;
}

.target {
  display: flex;
  flex: 1;
  flex-direction: column;
  justify-content: center;
  min-width: 0;
  min-height: 48px;
  padding: 6px 0;
  color: inherit;
  font: inherit;
  font-size: var(--text-m);
  text-align: left;
  overflow-wrap: anywhere;
  background: none;
  border: 0;
}

.name,
small {
  color: var(--muted);
  font-size: var(--text-s);
}
</style>
