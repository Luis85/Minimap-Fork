<script setup lang="ts">
/** Die Einträge aus Minimap an einer eigenen Nachricht (remote-control/246). Ein Tipp öffnet, wofür es hier eine Ansicht gibt. */
import type { SentMention } from '../../mentions-store'
import { useOwnView } from '../../composables/use-own-view'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import MentionIcon from './MentionIcon.vue'

const props = defineProps<{
  mentions: readonly SentMention[]
  /** Sie stehen im Verlauf; unterwegs und wartend öffnen sie noch nichts. */
  recorded: boolean
}>()
const t = useRemoteText()
const { navigation, sessions } = usePhone()

const own = useOwnView()

function wayTo({ kind, id, view }: SentMention): (() => void) | undefined {
  if (!props.recorded) return undefined
  if (kind === 'view') return view && own?.wayTo(view)
  if (id === undefined || kind === 'file') return undefined
  if (kind !== 'session') return () => navigation.openLink({ kind, id })
  const row = sessions.rows.value?.find((one) => one.id === id)
  return row && (() => navigation.openSession(row))
}
</script>

<template>
  <ul>
    <li v-for="(one, index) in mentions" :key="index">
      <component
        :is="wayTo(one) ? 'button' : 'span'"
        class="mention"
        :type="wayTo(one) ? 'button' : undefined"
        @click="wayTo(one)?.()"
      >
        <MentionIcon :kind="one.kind" />
        <span class="visually-hidden">{{ t.mentions.kinds[one.kind] }}</span>
        <span class="title">{{ one.title }}</span>
        <span v-if="one.gone" class="gone">{{ t.mentions.gone }}</span>
      </component>
    </li>
  </ul>
</template>

<style scoped>
ul {
  display: grid;
  justify-items: end;
  min-width: 0;
  margin: 0;
  padding: 0;
  list-style: none;
}

li {
  min-width: 0;
  max-width: calc(100% - 40px);
}

.mention {
  display: flex;
  gap: 6px;
  align-items: center;
  max-width: 100%;
  min-width: 0;
  padding: 2px 0;
  color: var(--muted);
  font: inherit;
  font-size: var(--text-s);
  text-align: left;
  background: none;
  border: 0;
}

button.mention {
  min-height: 44px;
  color: var(--text);
  cursor: pointer;
}

button.mention:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}

button .title {
  text-decoration: underline;
  text-decoration-color: var(--line-strong);
  text-underline-offset: 3px;
}

svg {
  flex: none;
  width: 14px;
  height: 14px;
}

.title {
  min-width: 0;
  overflow-wrap: anywhere;
}

.gone {
  flex: none;
  color: var(--amber);
  font-weight: 600;
}
</style>
