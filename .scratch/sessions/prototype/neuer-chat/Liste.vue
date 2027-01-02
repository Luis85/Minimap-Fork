<script setup lang="ts">
/** Die Chatliste mit den Entwürfen darüber: höchstens drei, damit „braucht dich“ oben sichtbar bleibt. Verworfene lassen sich dort zurückholen, wo sie standen. */
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import AppIcon from '@src/renderer/src/components/ui/AppIcon.vue'
import SessionTreeRow from '@src/renderer/src/components/sessions/SessionTreeRow.vue'
import type { TreeRow } from '@src/renderer/src/sessions/session-tree'
import type { Session } from '@src/shared/session'
import { targets, type DraftEntry } from './entwuerfe'
import type { texts } from './texte'

const SHOWN = 3
const props = defineProps<{
  words: (typeof texts)['de']
  drafts: DraftEntry[]
  discarded: DraftEntry[]
  rows: TreeRow<Session>[]
  open: string | undefined
  sending: ReadonlySet<string>
  titleOf: (one: DraftEntry) => string
  /** Steht kurz an der Zeile eines Entwurfs, den ein anderes Fenster zeigt. */
  elsewhere: string | undefined
}>()
const emit = defineEmits<{ create: []; show: [id: string]; discard: [id: string]; restore: [id: string] }>()
const all = ref(false)
const listed = computed(() =>
  all.value ? props.drafts : props.drafts.filter((one, index) => index < SHOWN || one.id === props.open)
)
const hidden = computed(() => props.drafts.length - listed.value.length)
/** Was die Zeile außer dem Titel sagt: das Dringendste zuerst. */
function word(one: DraftEntry): string {
  const w = props.words
  if (props.sending.has(one.id)) return w.sendingShort
  if (one.refused) return w.notSentShort
  if (one.elsewhere) return w.elsewhere
  if (one.from) return w.fromShort
  return one.files.length ? (one.files.length === 1 ? w.file : w.files(one.files.length)) : ''
}
const tip = (one: DraftEntry): string =>
  [props.titleOf(one), targets.find(({ value }) => value === one.target)?.name, one.folder === 'suche' && props.words.worktree('suche'), one.ticket && `#${one.ticket}`]
    .filter(Boolean)
    .join('\n')

const box = useTemplateRef('box')
/** Der Baum ist eine Tab-Stelle; die Pfeile wandern darin. */
const active = ref<string>()
const activeKey = computed(() => {
  const keys = props.rows.map(({ node }) => node.key)
  return [active.value, props.open].find((key) => key && keys.includes(key)) ?? keys[0]
})
const focusKey = (key: string | undefined) =>
  void nextTick(() => box.value?.querySelector<HTMLElement>(`[data-key="${key}"]`)?.focus())
function move(event: KeyboardEvent): void {
  const keys = props.rows.map(({ node }) => node.key)
  const at = keys.indexOf(activeKey.value ?? '')
  const next = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: keys.length - 1 }[event.key]
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    if (activeKey.value) emit('show', activeKey.value)
  } else if (next !== undefined) {
    event.preventDefault()
    active.value = keys[Math.min(Math.max(next, 0), keys.length - 1)]
    focusKey(active.value)
  }
}
const create = useTemplateRef('create')
defineExpose({
  /** Nach dem Schließen oder Verwerfen: dorthin, wo es weitergeht. */
  focus(id: string | undefined, what: 'row' | 'undo' = 'row') {
    void nextTick(() => {
      const found = box.value?.querySelector<HTMLElement>(what === 'undo' ? `[data-undo="${id}"]` : `[data-key="${id}"]`)
      ;(found ?? create.value)?.focus()
    })
  }
})
</script>

<template>
  <nav ref="box" class="leiste side-panel" :aria-label="words.chats">
    <div class="kopf">
      <h2>{{ words.chats }}</h2>
      <button ref="create" type="button" class="button neu" @click="emit('create')"><AppIcon name="plus" /> {{ words.newChat }}</button>
    </div>
    <section v-if="drafts.length || discarded.length" class="entwuerfe" :aria-label="words.drafts">
      <h3>{{ words.drafts }}</h3>
      <ul>
        <li v-for="one in discarded" :key="one.id" class="verworfen">
          <span class="truncate" :title="titleOf(one)">{{ words.discardedOne(titleOf(one)) }}</span>
          <button type="button" class="button quiet" :data-undo="one.id" @click="emit('restore', one.id)">{{ words.undo }}</button>
        </li>
        <li v-for="one in listed" :key="one.id" class="eintrag">
          <button
            type="button"
            class="row side-row"
            :class="{ current: one.id === open }"
            :aria-current="one.id === open ? 'true' : undefined"
            :data-key="one.id"
            :title="tip(one)"
            @click="emit('show', one.id)"
            @keydown.delete="emit('discard', one.id)"
          >
            <span v-if="sending.has(one.id)" class="spinner small" aria-hidden="true"></span>
            <AppIcon v-else name="rename" class="small" />
            <span class="titel truncate">{{ titleOf(one) }}</span>
            <span v-if="word(one)" class="leise">{{ word(one) }}</span>
          </button>
          <button v-if="!sending.has(one.id)" type="button" class="icon-button weg" :aria-label="words.discardOne(titleOf(one))" :title="words.discard" @click="emit('discard', one.id)"><AppIcon name="trash" class="small" /></button>
          <span v-if="elsewhere === one.id" class="hinweis">{{ words.otherWindow }}</span>
        </li>
      </ul>
      <button v-if="hidden || all" type="button" class="button quiet mehr" :aria-expanded="all" @click="all = !all">{{ all ? words.fewer : words.more(hidden) }}</button>
    </section>
    <ul role="tree" :aria-label="words.chats" @keydown="move">
      <SessionTreeRow v-for="one in rows" :key="one.node.key" :row="one" :active="one.node.key === activeKey" :current="one.node.key === open" @click="emit('show', one.node.key)" />
    </ul>
  </nav>
</template>

<style scoped>
.leiste {
  min-width: 0;
  padding: 8px;
  overflow: auto;
  border-right: 1px solid var(--line);
  background: var(--sidebar);
}
.kopf {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 0 0 8px 8px;
}
h2,
h3 {
  margin: 0;
  font-size: var(--text-s);
}
h3 {
  padding: 4px 8px;
  color: var(--muted);
}
.neu {
  height: 28px;
  min-height: 0;
  padding-block: 0;
  font-size: var(--text-s);
}
ul {
  margin: 0;
  padding: 0;
  list-style: none;
}
.entwuerfe {
  margin-bottom: 8px;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--line);
}
.eintrag {
  position: relative;
}
.row {
  width: 100%;
  height: 30px;
  padding: 0 8px;
  text-align: left;
  background: transparent;
  border: 0;
}
.row.current {
  background: var(--selected);
}
[role='tree'] > :deep(li) {
  box-sizing: border-box;
}
.row .spinner {
  flex: none;
}
.titel {
  flex: 1;
  min-width: 0;
}
.leise {
  flex: none;
  color: var(--muted);
  font-size: var(--text-s);
}
/* Verwerfen erst unter der Maus oder mit dem Fokus: Die Liste bleibt ruhig. */
.weg {
  position: absolute;
  top: 1px;
  right: 2px;
  opacity: 0;
  background: var(--hover);
}
.eintrag:hover .weg,
.weg:focus-visible {
  opacity: 1;
}
.verworfen {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  height: 30px;
  padding-left: 8px;
  color: var(--muted);
  font-size: var(--text-s);
}
.verworfen .button,
.mehr {
  height: 26px;
  min-height: 0;
  padding: 0 8px;
  font-size: var(--text-s);
}
.hinweis {
  display: block;
  padding: 0 8px 4px 29px;
  color: var(--muted);
  font-size: var(--text-s);
}
</style>
