<script setup lang="ts">
/**
 * Entwurf (composer/05): die Handyseite von Remote Control mit dem gemeinsamen Composer und dem gemeinsamen Verlauf. Rahmen,
 * Kopf, Zeilen und Reiter sind die echten; nur was im Plan „Ein Composer, ein Verlauf“ steht, ist neu.
 */
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import { useClickdummy } from '@clickdummy/kit'
import { sessionIdFrom } from '@src/shared/brands'
import type { RemoteContext, RemoteRow } from '@src/shared/remote'
import { currentLanguage } from '@src/renderer/src/composables/use-i18n'
import PhoneFrame from '@src/renderer/src/phone/components/frame/PhoneFrame.vue'
import ScreenContent from '@src/renderer/src/phone/components/frame/ScreenContent.vue'
import ScreenDock from '@src/renderer/src/phone/components/frame/ScreenDock.vue'
import ScreenTop from '@src/renderer/src/phone/components/frame/ScreenTop.vue'
import ScreenView from '@src/renderer/src/phone/components/frame/ScreenView.vue'
import TabBar from '@src/renderer/src/phone/components/navigation/TabBar.vue'
import SessionHeader from '@src/renderer/src/phone/components/sessions/SessionHeader.vue'
import SessionRow from '@src/renderer/src/phone/components/sessions/SessionRow.vue'
import RowButton from '@src/renderer/src/phone/components/ui/RowButton.vue'
import { useRemoteText } from '@src/renderer/src/phone/composables/use-remote-text'
import type { Tab } from '@src/renderer/src/phone/route'
import { stateWord } from '@src/renderer/src/phone/sessions/row-words'
import { useNativeChatStore } from '@src/renderer/src/stores/native-chat'
import 'virtual:phone-ui'
import '@src/renderer/src/phone/phone.css'
import './entwurf.css'
import { briefText, newBrief, nextBrief, withKind } from '../../../sessions/prototype/neuer-chat/auftrag'
import Composer from '../../../sessions/prototype/neuer-chat/Composer.vue'
import { UMFELDER, type UmfeldId } from '../../../sessions/prototype/neuer-chat/einsatz'
import { entry, lastChoice, remember, type DraftEntry } from '../../../sessions/prototype/neuer-chat/entwuerfe'
import { insideOf } from '../../../sessions/prototype/neuer-chat/mitgegeben'
import { texts } from '../../../sessions/prototype/neuer-chat/texte'
import Verlauf, { type Row } from '../../../sessions/prototype/neuer-chat/Verlauf.vue'

interface Chat {
  row: RemoteRow
  entry: DraftEntry
  messages: Row[]
  filled: number
}
// Die Handyseite trägt das dunkle Design an `html` (phone/index.html).
document.documentElement.classList.add('dark')
const { state } = useClickdummy()
const t = useRemoteText()
const language = currentLanguage()
const w = texts[language]
const fields = useNativeChatStore()

const remoteRow = (id: string, title: string, status: RemoteRow['status'], provider: RemoteRow['provider'], quietMs: number): RemoteRow =>
  ({
  kind: 'native', id, title, status, provider, project: 'Nordlicht', quietMs, place: 'chat'
})
const minute = 60_000
const samples = (): Chat[] => [
  {
    row: remoteRow('h1', 'Anmeldung erneuern', 'running', 'claude', 0),
    entry: entry({ id: 'h1', name: 'Anmeldung erneuern' }),
    filled: 34,
    messages: [
      {
        kind: 'own',
        text: 'Die Anmeldung soll 30 Tage halten, aber nur auf eigenen Geräten.',
        carried: {
          from: undefined,
          files: ['src/anmeldung/sitzung.ts', 'src/anmeldung/geraet.ts'],
          ticket: '01',
          items: ['Pull Request #12 Anmeldung erneuern'],
          extra: 'Fertig, wenn: Die App fragt auf fremden Geräten jedes Mal.\nErgebnis: Fertige Änderung\nFrag nach, bevor du anfängst, wenn etwas unklar ist.'
        }
      },
      { kind: 'work', steps: [{ text: 'src/anmeldung/sitzung.ts', state: 'done' }, { text: 'npm test', state: 'failed' }] },
      { kind: 'answer', text: 'Die Dauer stand an drei Stellen, jetzt an einer. Ein Test scheitert noch: Er erwartet 12 Stunden auf allen Geräten.\n\nSoll ich den Test an die neue Regel anpassen?' },
      { kind: 'own', text: 'Ja, bitte.' },
      { kind: 'wake' },
      { kind: 'work', steps: [{ text: 'sitzung.test.ts', state: 'done' }, { text: 'npm test', state: 'running' }] }
    ]
  },
  ...(
    [
      ['h2', 'Anmeldung prüfen', 'needs-you', 'claude', 4 * minute, 'Darf ich die Testdaten löschen?'],
      ['h3', 'CSV-Export planen', 'free', 'codex', 12 * minute, 'Der Plan steht: drei Schritte, jeder einzeln prüfbar.'],
      ['h4', 'Messwerte einlesen', 'free', 'claude', 95 * minute, 'Alle Messwerte sind eingelesen.'],
      ['h5', 'Release-Notizen', 'free', 'claude', 26 * 60 * minute, 'Die Notizen sind fertig.']
    ] as const
  ).map(
    ([id, title, status, provider, quiet, text]): Chat => ({
      row: remoteRow(id, title, status, provider, quiet),
      entry: entry({ id, name: title, target: provider === 'codex' ? 'codex' : 'claude:privat' }),
      filled: 11,
      messages: [{ kind: 'answer', text }]
    })
  )
]
function begin(around: UmfeldId): DraftEntry {
  const spot = UMFELDER[around]
  return entry({ ...lastChoice(), around, brief: newBrief({ seen: 'seen' in spot ? spot.seen : undefined }) })
}
const pullTitle = '#12 Anmeldung erneuern'
const chats = ref<Chat[]>(samples())
const tab = ref<Tab>('chats')
const open = ref<string>()
/** Je Ort ein angefangener Chat, wie heute am Handy. */
const drafts = ref<{ list: DraftEntry; pull: DraftEntry; fork?: DraftEntry | undefined }>({ list: begin('projekt'), pull: begin('aenderungen') })
/** Die Fortsetzung eines Chats ist ein eigener Entwurf; was unter der Liste angefangen ist, bleibt dort. */
const forking = ref(false)
const pullOpen = ref(false)
const sending = ref(false)
let timer = 0

const chat = computed(() => (tab.value === 'chats' ? chats.value.find(({ row }) => row.id === open.value) : undefined))
const spot = computed((): 'list' | 'pull' | 'fork' => (tab.value === 'pulls' ? 'pull' : forking.value ? 'fork' : 'list'))
const current = computed(() => chat.value?.entry ?? drafts.value[spot.value] ?? drafts.value.list)
const detail = computed(() => !!chat.value || sending.value || forking.value || (tab.value === 'pulls' && pullOpen.value))
const sent = ref<Row>()
const context = computed((): RemoteContext | undefined => chat.value && { used: chat.value.filled * 2000, limit: 200_000, fraction: chat.value.filled / 100, level: 1, current: true })
const inside = computed(() => insideOf(chat.value?.messages ?? [], w))
const composer = useTemplateRef<InstanceType<typeof Composer>>('composer')
const scroller = useTemplateRef<HTMLElement>('end')
const toEnd = () => void nextTick(() => scroller.value?.scrollIntoView({ block: 'end' }))

watch(
  state,
  (name) => {
    window.clearTimeout(timer)
    sending.value = false
    forking.value = false
    chats.value = samples()
    drafts.value = { list: begin('projekt'), pull: begin('aenderungen') }
    if (name === 'auftrag') drafts.value.list = { ...drafts.value.list, text: 'Der Download bricht ab.', brief: withKind(newBrief(), 'fix') }
    tab.value = name === 'pull' ? 'pulls' : 'chats'
    pullOpen.value = name === 'pull'
    open.value = ['chat', 'schreiben', 'menue', 'suche'].includes(name) ? 'h1' : undefined
    if (['neu', 'schreiben', 'auftrag'].includes(name)) void nextTick(() => composer.value?.focus())
  },
  { immediate: true }
)

const field = (one: DraftEntry) => fields.draftFor(sessionIdFrom(one.id)!)
const change = (part: Partial<DraftEntry>): void => void Object.assign(current.value, part)
const own = (one: DraftEntry, text: string, files: string[]): Row => ({
  kind: 'own',
  text,
  carried: { from: undefined, files, ticket: one.ticket, items: [...one.brief.items], extra: briefText(one.brief, w.brief) }
})
function answer(one: Chat): void {
  window.setTimeout(() => {
    one.row.status = 'free'
    one.filled += 3
    one.messages.push({ kind: 'answer', text: language === 'de' ? 'Ich habe angefangen und melde mich mit einem Plan.' : 'I have started and will come back with a plan.' })
  }, 3000)
}
function send(): void {
  const one = current.value
  const draft = field(one)
  const files = draft.references.flatMap((ref) => (ref.kind === 'file' ? [String(ref.entry)] : []))
  const message = own(one, draft.text, files)
  draft.text = ''
  draft.references = []
  // Danach geht die Bildschirmtastatur zu, wie heute am Handy.
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  if (chat.value) {
    chat.value.messages.push(message)
    chat.value.row.status = 'running'
    one.brief = nextBrief(one.brief)
    answer(chat.value)
    return toEnd()
  }
  const from = spot.value
  sending.value = true
  sent.value = message
  timer = window.setTimeout(() => {
    remember(one)
    const title = one.name || (message.kind === 'own' && message.text.split('\n')[0]) || Object.values(one.brief.fields).find(Boolean) || w.newChat
    chats.value.unshift({ row: remoteRow(one.id, title, 'running', one.target === 'codex' ? 'codex' : 'claude', 0), entry: { ...one, name: title, brief: nextBrief(one.brief) }, filled: 2, messages: [message] })
    if (from === 'fork') drafts.value.fork = undefined
    else drafts.value[from] = begin(from === 'pull' ? 'aenderungen' : 'projekt')
    forking.value = false
    sending.value = false
    tab.value = 'chats'
    open.value = one.id
    answer(chats.value[0]!)
  }, 900)
}
function show(id: string): void {
  open.value = id
  toEnd()
}
function back(): void {
  open.value = undefined
  pullOpen.value = false
  forking.value = false
}
function toTab(next: Tab): void {
  if (next !== 'chats' && next !== 'pulls') return
  tab.value = next
  back()
}
function quote(text: string): void {
  const draft = field(current.value)
  draft.text = [draft.text.trim(), `${text.replace(/^/gm, '> ')}\n\n`].filter(Boolean).join('\n\n')
  composer.value?.focus()
}
function compact(): void {
  const one = chat.value
  if (!one) return
  const to = Math.min(one.filled, 6)
  one.messages.push({ kind: 'wake', text: w.find.compacted(one.filled, to) })
  one.filled = to
  toEnd()
}
function fork(): void {
  const title = chat.value?.row.title
  if (!title) return
  back()
  drafts.value.fork = { ...begin('projekt'), from: { title, parts: ['ask', 'latest'] } }
  forking.value = true
  void nextTick(() => composer.value?.focus())
}
</script>

<template>
  <div class="schirm">
    <PhoneFrame :wide="false" :detail="detail" :closed="false">
      <template #list>
        <ScreenView class="native-chat">
          <template #header>
            <ScreenTop title="Nordlicht" root><span>{{ t.tabs[tab] }}</span></ScreenTop>
          </template>
          <ScreenContent>
            <template v-if="tab === 'chats'">
              <RowButton v-if="drafts.fork" :title="drafts.fork.text.split('\n')[0] || drafts.fork.from?.title || w.newChat" @click="forking = true"><span>{{ w.draft }}</span><span>{{ w.fromShort }}</span></RowButton>
              <SessionRow v-for="one in chats" :key="one.row.id" :row="one.row" :without="['project']" @open="show(one.row.id)" />
            </template>
            <RowButton v-else :title="pullTitle" @click="pullOpen = true"><span>{{ w.files(3) }}</span></RowButton>
          </ScreenContent>
          <template v-if="tab === 'chats' && !detail" #footer>
            <ScreenDock>
              <Composer
                ref="composer"
                :key="current.id"
                :entry="current"
                :words="w"
                :started="false"
                :sending="sending"
                :blocked="false"
                device="handy"
                :inside="inside"
                :filled="0"
                @send="send"
                @empty="send"
                @change="change"
              />
            </ScreenDock>
          </template>
        </ScreenView>
      </template>
      <template #view>
        <ScreenView class="native-chat">
          <template #header>
            <SessionHeader
              v-if="chat"
              :session="chat.row"
              :status="chat.row.status"
              :word="stateWord(chat.row, t)"
              :question="undefined"
              :context="context"
              :allows-all="false"
              :wakes="[undefined, undefined, undefined]"
              :about="false"
              :menu="false"
              @back="back"
              @about="composer?.showInside()"
            />
            <ScreenTop v-else :title="tab === 'pulls' ? pullTitle : w.newChat" @back="back"><span>{{ sending ? w.sending : t.tabs[tab] }}</span></ScreenTop>
          </template>
          <ScreenContent :key="chat?.row.id ?? tab" chat>
            <div class="inhalt">
              <Verlauf v-if="chat" :rows="chat.messages" :words="w" touch :running="chat.row.status === 'running'" @quote="quote" @fork="fork" />
              <Verlauf v-else-if="sending && sent" :rows="[sent]" :words="w" touch :running="false" />
              <template v-else-if="tab === 'pulls'">
                <p>Die Anmeldung hält jetzt 30 Tage auf eigenen Geräten und 12 Stunden auf fremden.</p>
                <RowButton v-for="file in ['src/anmeldung/sitzung.ts', 'src/anmeldung/geraet.ts', 'sitzung.test.ts']" :key="file" :title="file" single plain />
              </template>
              <span ref="end"></span>
            </div>
          </ScreenContent>
          <template #footer>
            <ScreenDock>
              <Composer
                ref="composer"
                :key="current.id"
                :entry="current"
                :words="w"
                :started="!!chat"
                :sending="sending"
                :blocked="false"
                device="handy"
                :menu-open="state === 'menue' || state === 'suche'"
                :typed="state === 'suche' ? 'anmeldung' : ''"
                :inside="inside"
                :filled="chat?.filled ?? 0"
                @send="send"
                @empty="send"
                @change="change"
                @compact="compact"
                @fork="fork"
              />
            </ScreenDock>
          </template>
        </ScreenView>
      </template>
      <template #navigation>
        <TabBar :tab="tab" :waiting="{ chats: 1, pulls: 0, inbox: 0 }" :offered="{ inbox: true, pulls: true }" @select="toTab" />
      </template>
    </PhoneFrame>
  </div>
</template>

<style scoped>
/* Am Rechner ein Handy mit 390 px in der Mitte; am Handy selbst die ganze Seite. */
.schirm {
  width: min(390px, 100vw);
  margin: auto;
}
.schirm :deep(.composer) {
  --rand: 12px;

  flex: 1 1 100%;
  min-width: 0;
}
.inhalt {
  padding-top: 8px;
}
.inhalt > p {
  margin: 0 0 12px;
  line-height: 1.5;
}
</style>
