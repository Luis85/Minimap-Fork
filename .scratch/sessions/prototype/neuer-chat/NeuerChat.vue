<script setup lang="ts">
/**
 * Entwurf (sessions/131, 132; Fork-PR 62): Ein neuer Chat ist zuerst nur ein Entwurf. Er steht in der Liste, übersteht
 * einen Neustart und wird mit dem ersten Senden an derselben Stelle zum Chat.
 */
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import { useClickdummy } from '@clickdummy/kit'
import { currentLanguage } from '@src/renderer/src/composables/use-i18n'
import { sessionIdFrom } from '@src/shared/brands'
import { useNativeChatStore } from '@src/renderer/src/stores/native-chat'
import AppIcon from '@src/renderer/src/components/ui/AppIcon.vue'
import NativeChatIdentity from '@src/renderer/src/components/sessions/NativeChatIdentity.vue'
import SessionTreeRow from '@src/renderer/src/components/sessions/SessionTreeRow.vue'
import type { TreeRow } from '@src/renderer/src/sessions/session-tree'
import type { Session } from '@src/shared/session'
import { asSession, chats as sampleChats, type DraftChat } from '../chat-status/daten'
import { shown, useDraftWords, type DraftStatus } from '../chat-status/woerter'
import '../chat-status/status.css'
import Composer from './Composer.vue'
import { eight, entry, handover, isEmpty, store, stored, two, type DraftEntry } from './entwuerfe'
import { texts } from './texte'

interface Started extends DraftEntry {
  state: DraftStatus
  old?: 'ended' | 'runs' | 'unknown' | undefined
  answer?: string | undefined
}
const { state: scene, isOn } = useClickdummy()
const language = currentLanguage()
useDraftWords(language, false)
const w = texts[language]
const now = Date.now()
const old = sampleChats().slice(0, 8).filter(({ id }) => id !== 'c2')
const native = useNativeChatStore()

const drafts = ref<DraftEntry[]>([])
const started = ref<Started[]>([])
const open = ref<string>()
const sending = ref(false)
const refused = ref<'login' | 'limit' | 'disk'>()
const removed = ref<{ entry: DraftEntry; at: number }>()
const aside = computed(() => scene.value === 'seitenleiste')
const composer = useTemplateRef<InstanceType<typeof Composer>>('composer')
const current = computed((): DraftEntry | Started | undefined =>
  [...drafts.value, ...started.value].find(({ id }) => id === open.value)
)
const running = computed(() => started.value.find(({ id }) => id === open.value))
const focus = () => void nextTick(() => composer.value?.focus())

function setUp(name: string): void {
  refused.value = undefined
  removed.value = undefined
  started.value = []
  const saved = stored(name)
  if (saved) {
    drafts.value = saved.drafts
    open.value = saved.drafts.some(({ id }) => id === saved.open) ? saved.open : undefined
    return focus()
  }
  const fresh = isOn('viele') ? eight() : ['leer', 'seitenleiste', 'terminal'].includes(name) ? [] : two()
  const message = 'Baue den Link zum Zurücksetzen in die E-Mail ein.'
  if (name === 'leer' || name === 'seitenleiste') fresh.unshift(entry())
  if (name === 'terminal') fresh.unshift(entry({ kind: 'terminal' }))
  if (name === 'fortsetzen') fresh.unshift(entry({ from: { title: 'Sitzungsdauer klären', text: handover } }))
  if (name.startsWith('unklar')) {
    const one = entry({ text: message, provider: 'codex' })
    started.value = [{ ...one, state: 'unclear', old: name === 'unklar-beendet' ? 'ended' : name === 'unklar-laeuft' ? 'runs' : 'unknown' }]
    open.value = one.id
  } else open.value = name === 'entwuerfe' ? undefined : fresh[0]?.id
  if (name === 'abgelehnt') refused.value = isOn('limit') ? 'limit' : isOn('platte') ? 'disk' : 'login'
  drafts.value = fresh
  focus()
}
watch(scene, setUp, { immediate: true })
watch([drafts, open], () => store(scene.value, drafts.value, open.value), { deep: true })

/** Ein leerer Entwurf bleibt nicht zurück. */
function leave(): void {
  const one = drafts.value.find(({ id }) => id === open.value)
  if (one && isEmpty(one)) drafts.value = drafts.value.filter((other) => other !== one)
  refused.value = undefined
  open.value = undefined
}
function show(id: string): void {
  if (id === open.value) return
  leave()
  open.value = id
  focus()
}
/** Ist schon ein leerer Entwurf offen, geht der Fokus dorthin. */
function create(): void {
  const one = drafts.value.find(({ id }) => id === open.value)
  if (one && isEmpty(one)) return focus()
  leave()
  const next = entry()
  drafts.value = [next, ...drafts.value]
  open.value = next.id
  focus()
}
function change(part: Partial<DraftEntry>): void {
  const one = drafts.value.find(({ id }) => id === open.value)
  if (one) Object.assign(one, part)
  if (part.provider) refused.value = undefined
}
function discard(): void {
  const at = drafts.value.findIndex(({ id }) => id === open.value)
  const one = drafts.value[at]
  if (!one) return
  drafts.value.splice(at, 1)
  open.value = undefined
  refused.value = undefined
  if (!isEmpty(one)) removed.value = { entry: one, at }
}
function restore(): void {
  if (!removed.value) return
  drafts.value.splice(removed.value.at, 0, removed.value.entry)
  open.value = removed.value.entry.id
  removed.value = undefined
  focus()
}
/** Bestätigt: Aus dem Entwurf wird der Chat, an derselben Stelle. */
function send(): void {
  const one = current.value
  if (!one || sending.value) return
  if (running.value) return void composer.value?.clear()
  sending.value = true
  window.setTimeout(() => {
    sending.value = false
    if (refused.value) return focus()
    drafts.value = drafts.value.filter((other) => other !== one)
    started.value = [{ ...one, state: 'running' }, ...started.value]
    composer.value?.clear()
    focus()
    later(one.id)
  }, 700)
}
function later(id: string): void {
  window.setTimeout(() => {
    const chat = started.value.find((one) => one.id === id)
    if (chat) Object.assign(chat, { state: open.value === id ? 'waiting' : 'free', answer: language === 'de' ? 'Ich habe angefangen und melde mich mit einem Plan.' : 'I have started and will come back with a plan.' })
  }, 3500)
}
function again(): void {
  const chat = running.value
  if (!chat) return
  Object.assign(chat, { state: 'running', old: undefined })
  focus()
  later(chat.id)
}
const firstLine = ({ text, files, from }: DraftEntry): string =>
  text.trim().split('\n')[0] || from?.title || files[0] || w.newChat
/** Was außer Text im Entwurf liegt: seine Herkunft, sonst die Zahl der Dateien. */
const fileWord = ({ files, from, text }: DraftEntry): string => (from && !text.trim() ? w.fromShort : files.length ? (files.length === 1 ? w.file : w.files(files.length)) : '')
const row = (one: DraftChat): TreeRow<Session> => ({
  node: { kind: 'session', key: one.id, session: { ...asSession(one, now), kind: undefined }, title: one.title, children: [] },
  depth: 0, position: 1, siblings: 1
})
const list = computed(() => [
  ...started.value.map((one) => row({ id: one.id, title: firstLine(one), feature: '', state: one.state, ago: 0, last: '', provider: one.provider })),
  ...old.map(row)
])
const openRow = (one: TreeRow<Session>) => started.value.some(({ id }) => id === one.node.key) && show(one.node.key)
const listed = computed(() => drafts.value.filter((one) => !isEmpty(one) || one.id === open.value))
const identity = (id: string) => sessionIdFrom(id)!
void native
</script>

<template>
  <div class="fenster" :class="{ aside }">
    <nav class="leiste side-panel" :aria-label="w.chats">
      <div class="kopf">
        <h2>{{ w.chats }}</h2>
        <button type="button" class="button neu" @click="create"><AppIcon name="plus" /> {{ w.newChat }}</button>
      </div>
      <section v-if="listed.length" :aria-label="w.drafts">
        <h3>{{ w.drafts }}</h3>
        <ul class="entwuerfe">
          <li v-for="one in listed" :key="one.id">
            <button type="button" class="row side-row" :class="{ current: one.id === open }" :aria-current="one.id === open" @click="show(one.id)">
              <AppIcon name="rename" class="small" />
              <span class="titel truncate">{{ firstLine(one) }}</span>
              <span v-if="fileWord(one)" class="leise">{{ fileWord(one) }}</span>
            </button>
          </li>
        </ul>
      </section>
      <ul role="tree" :aria-label="w.chats">
        <SessionTreeRow v-for="one in list" :key="one.node.key" :row="one" :active="false" :current="one.node.key === open" @click="openRow(one)" />
      </ul>
    </nav>
    <main v-if="aside" class="haupt"><h1 class="page-title">README.md</h1><p>Beispielprojekt Nordlicht.</p></main>
    <section v-if="current" class="chat" :aria-label="w.newChat">
      <header>
        <NativeChatIdentity v-if="running" :session-id="identity(current.id)" :title="firstLine(current)" :status="shown(running.state)" :provider-id="current.provider" />
        <template v-else>
          <h1><AppIcon name="rename" class="small" /> {{ w.newChat }}</h1>
          <span class="leise">{{ sending ? w.sending : w.draft }}</span>
          <button v-if="!isEmpty(current)" type="button" class="button quiet ganz-rechts" :disabled="sending" @click="discard">{{ w.discard }}</button>
        </template>
        <button type="button" class="icon-button" :class="{ 'ganz-rechts': running || isEmpty(current) }" :aria-label="w.close" :title="w.close" @click="leave">✕</button>
      </header>
      <div class="verlauf" aria-live="polite">
        <template v-if="running">
          <p class="eigene">{{ current.text || w.untitled }}</p>
          <div v-if="running.state === 'unclear'" class="unklar" role="status">
            <p><strong>{{ w.unclear }}</strong> · {{ running.old === 'ended' ? w.ended : running.old === 'runs' ? w.stillRuns : w.unknown }}</p>
            <div class="knoepfe">
              <button v-if="running.old === 'runs'" type="button" class="button" @click="running.old = 'ended'">{{ w.stop }}</button>
              <template v-else>
                <button type="button" class="button" @click="again">{{ running.old === 'ended' ? w.again : w.anyway }}</button>
                <span class="leise">{{ w.twice }}</span>
              </template>
            </div>
          </div>
          <p v-if="running.answer" class="antwort">{{ running.answer }}</p>
        </template>
      </div>
      <div class="unten">
        <Composer
          ref="composer"
          :key="current.id"
          :entry="current"
          :words="w"
          :started="!!running"
          :sending="sending"
          :blocked="running?.state === 'unclear' || running?.state === 'running'"
          @send="send"
          @empty="send"
          @change="change"
        >
          <template #notice>
            <div v-if="refused && !running" class="abgelehnt" role="alert">
              <span><strong>{{ w.notSent }}</strong> · {{ w.reasons[refused] }}</span>
              <button type="button" class="button" @click="refused === 'limit' ? change({ provider: 'codex' }) : (refused = undefined)">{{ w.fix[refused] }}</button>
            </div>
          </template>
        </Composer>
      </div>
    </section>
    <main v-else-if="!aside" class="leer">
      <button type="button" class="button primary" @click="create"><AppIcon name="plus" /> {{ w.newChat }}</button>
    </main>
    <div v-if="removed" class="meldung" role="status">
      {{ w.discarded }} <button type="button" class="button quiet" @click="restore">{{ w.undo }}</button>
    </div>
  </div>
</template>

<style scoped>
.fenster {
  position: relative;
  display: grid;
  grid-template-columns: 252px minmax(0, 1fr);
  height: 100vh;
  background: var(--base);
}
.fenster.aside {
  grid-template-columns: 252px minmax(0, 1fr) 380px;
}
.leiste {
  min-width: 0;
  padding: 10px 8px;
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
  padding: 6px 8px 4px;
  color: var(--muted);
}
.neu {
  font-size: var(--text-s);
}
ul {
  margin: 0;
  padding: 0;
  list-style: none;
}
.entwuerfe {
  margin-bottom: 10px;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--line);
}
.entwuerfe .row {
  width: 100%;
  height: 30px;
  padding: 0 8px;
  text-align: left;
  background: transparent;
  border: 0;
}
.entwuerfe .row.current {
  background: var(--selected);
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
.haupt {
  padding: 28px 34px;
  overflow: auto;
}
.aside .chat {
  border-left: 1px solid var(--line);
}
.chat {
  display: grid;
  grid-template-rows: 44px minmax(0, 1fr) auto;
  min-width: 0;
  container-type: inline-size;
}
header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 10px 0 14px;
  border-bottom: 1px solid var(--line);
}
header h1 {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0;
  font-size: var(--text-base);
}
.ganz-rechts {
  margin-inline-start: auto;
}
.verlauf,
.unten {
  box-sizing: border-box;
  width: 100%;
  max-width: 760px;
  margin-inline: auto;
  padding: 16px 20px;
}
.verlauf {
  overflow: auto;
}
.eigene {
  width: fit-content;
  max-width: 80%;
  margin: 0 0 8px auto;
  padding: 9px 14px;
  border: 1px solid var(--line);
  border-radius: var(--radius-l);
  background: var(--surface);
}
.unklar {
  display: grid;
  justify-items: end;
  gap: 8px;
  font-size: var(--text-s);
}
.unklar p {
  margin: 0;
}
.unklar strong {
  color: var(--amber);
}
.knoepfe {
  display: flex;
  flex-direction: row-reverse;
  align-items: center;
  gap: 10px;
}
.abgelehnt {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px 12px;
  padding: 7px 8px 7px 12px;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-l);
  background: var(--surface);
}
.leer {
  display: grid;
  place-items: center;
}
.meldung {
  position: absolute;
  bottom: 18px;
  left: 50%;
  padding: 6px 8px 6px 14px;
  translate: -50%;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-l);
  background: var(--surface);
}
@media (max-width: 760px) {
  .fenster,
  .fenster.aside {
    grid-template-columns: minmax(0, 1fr);
  }
  .leiste,
  .aside .haupt {
    display: none;
  }
}
</style>
