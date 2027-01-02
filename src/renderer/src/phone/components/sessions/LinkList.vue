<script setup lang="ts" generic="T extends Omit<ChatLink, 'by'> & { by?: ChatLink['by'] }">
/** Verknüpfungen nach ihrer Art (remote-control/238, 536): was es noch gibt, öffnet ein Tipp. */
import { computed } from 'vue'
import { linkKey, linkKinds, linkName, type ChatLink } from '../../../../../shared/sessions/chat-links'
import { useRemoteText } from '../../composables/use-remote-text'

const props = defineProps<{
  links: readonly T[]
  /** Ob ein Tipp etwas öffnen kann; was nicht, ist kein Knopf. */
  reachable?: (link: T) => boolean
}>()
const emit = defineEmits<{ open: [link: T] }>()
defineSlots<{ default?(props: { link: T; label: string }): unknown }>()
const t = useRemoteText()
const isNumber = (id: string) => /^\d+$/.test(id)

function rowOf(link: T) {
  const { kind, id, title, state, was, by, working } = link
  const words = t.value.linked
  const notes = [
    working && words.working,
    state && words.states[state],
    was && words.was(was),
    by === 'agent' && words.byAgent
  ]
  // Ein Pull Request ohne Nummer steht noch in keinem Backlog.
  const opens = state !== 'gone' && (kind !== 'pull-request' || isNumber(id)) && (props.reachable?.(link) ?? true)
  return {
    ...{ link, title, key: linkKey(link), name: linkName(words.kinds[kind], link, title) },
    notes: notes.filter(Boolean).join(' · '),
    opens,
    press: opens ? { type: 'button', onClick: () => emit('open', link) } : {}
  }
}
const groups = computed(() =>
  linkKinds.flatMap((kind) => {
    const rows = props.links.filter((link) => link.kind === kind).map(rowOf)
    const name = t.value.linked.groups[kind]
    return rows.length ? [{ name, title: rows.length > 1 ? `${name} · ${rows.length}` : name, rows }] : []
  })
)
</script>

<template>
  <section v-for="group in groups" :key="group.name" :aria-label="group.name">
    <h4>{{ group.title }}</h4>
    <ul class="divide-y divide-default">
      <li v-for="row in group.rows" :key="row.key">
        <component :is="row.opens ? 'button' : 'span'" class="target" v-bind="row.press">
          <span class="name">{{ row.name }}</span>
          <span v-if="row.title">{{ row.title }}</span>
          <small v-if="row.notes">{{ row.notes }}</small>
        </component>
        <slot :link="row.link" :label="row.name" />
      </li>
    </ul>
  </section>
</template>

<style scoped>
h4 {
  margin: 0;
  padding-top: 10px;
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

li > :slotted(button) {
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
