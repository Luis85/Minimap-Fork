<script setup lang="ts">
/**
 * Entwurf (composer/05): die Handyseite von Remote Control mit dem gemeinsamen Composer und dem gemeinsamen Verlauf. Rahmen,
 * Kopf, Zeilen und Reiter sind die echten; nur was im Plan „Ein Composer, ein Verlauf“ steht, ist neu.
 */
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import { useClickdummy } from '@clickdummy/kit'
import { sessionIdFrom } from '@src/shared/brands'
import type { RemoteRow } from '@src/shared/remote'
import { currentLanguage } from '@src/renderer/src/composables/use-i18n'
import PhoneFrame from '@src/renderer/src/phone/components/frame/PhoneFrame.vue'
import ScreenContent from '@src/renderer/src/phone/components/frame/ScreenContent.vue'
import ScreenDock from '@src/renderer/src/phone/components/frame/ScreenDock.vue'
import ScreenTop from '@src/renderer/src/phone/components/frame/ScreenTop.vue'
import ScreenView from '@src/renderer/src/phone/components/frame/ScreenView.vue'
import TabBar from '@src/renderer/src/phone/components/navigation/TabBar.vue'
import NativeProviderMark from '@src/renderer/src/components/sessions/NativeProviderMark.vue'
import MenuButton from '@src/renderer/src/phone/components/sessions/MenuButton.vue'
import SessionRow from '@src/renderer/src/phone/components/sessions/SessionRow.vue'
import RowButton from '@src/renderer/src/phone/components/ui/RowButton.vue'
import StateWord from '@src/renderer/src/phone/components/ui/StateWord.vue'
import { chatLooks } from '@src/renderer/src/phone/state-looks'
import { useRemoteText } from '@src/renderer/src/phone/composables/use-remote-text'
import type { Tab } from '@src/renderer/src/phone/route'
import { stateWord } from '@src/renderer/src/phone/sessions/row-words'
import { useNativeChatStore } from '@src/renderer/src/stores/native-chat'
import 'virtual:phone-ui'
import '@src/renderer/src/phone/phone.css'
import './entwurf.css'
import { briefText, newBrief, nextBrief, notesOf, withKind } from '../../../sessions/prototype/neuer-chat/auftrag'
import Composer from '../../../sessions/prototype/neuer-chat/Composer.vue'
import { UMFELDER, type UmfeldId } from '../../../sessions/prototype/neuer-chat/einsatz'
import { entry, lastChoice, remember, shares, type DraftEntry } from '../../../sessions/prototype/neuer-chat/entwuerfe'
import { useRun, type Own, type Running } from '../../../sessions/prototype/neuer-chat/lauf'
import { insideOf, nothing } from '../../../sessions/prototype/neuer-chat/mitgegeben'
import { firstPrototype, longAnswer, openDecision } from '../../../sessions/prototype/neuer-chat/beispiele'
import ZumEnde from '../../../sessions/prototype/neuer-chat/ZumEnde.vue'
import { useEnd } from '../../../sessions/prototype/neuer-chat/ende'
import { lastRead, useKeptFocus } from '../../../sessions/prototype/neuer-chat/fokus'
import { useParts } from '../../../sessions/prototype/neuer-chat/teile'
import Vorschau from '../../../sessions/prototype/neuer-chat/Vorschau.vue'
import { texts } from '../../../sessions/prototype/neuer-chat/texte'
import Verlauf from '../../../sessions/prototype/neuer-chat/Verlauf.vue'

interface Chat extends Running {
  row: RemoteRow
  entry: DraftEntry
  released: string[]
  changes: string[]
  branches: { id: string; name: string }[]
}
const blank = () => ({ waits: [], released: [], changes: [], branches: [] })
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
const samples = (name: string): Chat[] => [
  {
    row: remoteRow('h1', 'Anmeldung erneuern', name === 'laeuft' ? 'running' : name === 'entscheidung' ? 'needs-you' : 'free', 'claude', 0),
    entry: entry({ id: 'h1', name: 'Anmeldung erneuern' }),
    ...blank(),
    waits: name === 'laeuft' ? [{ kind: 'own', text: 'Danach bitte auch die Hilfe anpassen.' }] : [],
    changes: ['src/anmeldung/sitzung.ts', 'src/anmeldung/geraet.ts', 'src/anmeldung/sitzung.test.ts'],
    filled: 34,
    messages: [
      {
        kind: 'own',
        text: 'Die Anmeldung soll 30 Tage halten, aber nur auf eigenen Geräten.',
        carried: {
          from: undefined,
          files: ['src/anmeldung/sitzung.ts', 'src/anmeldung/geraet.ts'],
          ticket: '01',
          items: [`${w.find.one.pulls} #12 Anmeldung erneuern`],
          extra: 'Fertig, wenn: Die App fragt auf fremden Geräten jedes Mal.\nErgebnis: Fertige Änderung\nFrag nach, bevor du anfängst, wenn etwas unklar ist.'
        }
      },
      { kind: 'work', steps: [{ text: 'src/anmeldung/sitzung.ts', state: 'done' }, { text: 'npm test', state: 'failed' }] },
      { kind: 'answer', text: 'Die Dauer stand an drei Stellen, jetzt an einer. Ein Test scheitert noch: Er erwartet 12 Stunden auf allen Geräten.\n\nSoll ich den Test an die neue Regel anpassen?' },
      { kind: 'own', text: 'Ja, bitte.' },
      { kind: 'wake' },
      { kind: 'work', steps: [{ text: 'sitzung.test.ts', state: 'done' }, { text: 'npm test', state: name === 'laeuft' ? 'running' : 'done' }] },
      ...(name === 'laeuft' ? [] : [{ kind: 'answer' as const, text: 'Der Test prüft jetzt beide Fälle, und alle Tests laufen durch. Drei Dateien sind geändert.' }]),
      ...(name === 'entscheidung' ? [openDecision()] : []),
      ...(name === 'clickdummy' ? [firstPrototype()] : []),
      ...(name === 'lang' ? [{ kind: 'own' as const, text: 'Fass alles zusammen.' }, { kind: 'answer' as const, text: longAnswer }] : [])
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
      ...blank(),
      asked: status === 'needs-you' ? { text, what: 'rm -r testdaten' } : undefined,
      filled: 11,
      messages: [{ kind: 'answer', text: status === 'needs-you' ? 'Die Anmeldung ist geprüft. Es fehlt noch das Aufräumen.' : text }]
    })
  )
]
function begin(around: UmfeldId): DraftEntry {
  const spot = UMFELDER[around]
  return entry({ ...lastChoice(), around, brief: newBrief({ seen: 'seen' in spot && shares() ? spot.seen : undefined }) })
}
const pullTitle = '#12 Anmeldung erneuern'
const chats = ref<Chat[]>(samples(state.value))
const tab = ref<Tab>('chats')
const open = ref<string>()
/** Je Ort ein angefangener Chat, wie heute am Handy. */
const drafts = ref({ list: begin('projekt'), pull: begin('aenderungen') })
/** Fortsetzungen sind eigene Entwürfe, auch mehrere zugleich; was unter der Liste angefangen ist, bleibt dort. */
const forks = ref<DraftEntry[]>([])
const forking = ref<string>()
const fork = computed(() => forks.value.find(({ id }) => id === forking.value))
const pullOpen = ref(false)
const sending = ref(false)
let timer = 0

const chat = computed(() => (tab.value === 'chats' ? chats.value.find(({ row }) => row.id === open.value) : undefined))
const current = computed(() => chat.value?.entry ?? (tab.value === 'pulls' ? drafts.value.pull : (fork.value ?? drafts.value.list)))
const detail = computed(() => !!chat.value || sending.value || !!fork.value || (tab.value === 'pulls' && pullOpen.value))
const sent = ref<Own>()
const inside = computed(() => (chat.value ? insideOf(chat.value.messages, w, chat.value) : nothing))
const run = useRun<Chat>(w, (one) => one.row.status === 'running', (one, stand) => (one.row.status = stand === 'running' ? 'running' : stand === 'needs' ? 'needs-you' : 'free'))
const recipients = computed(() => chats.value.map(({ row }) => ({ id: row.id, name: row.status === 'free' ? row.title : `${row.title} · ${stateWord(row, t.value)}` })))
const composer = useTemplateRef<InstanceType<typeof Composer>>('composer')
const scroller = useTemplateRef<HTMLElement>('end')

watch(
  state,
  (name) => {
    window.clearTimeout(timer)
    sending.value = false
    forking.value = undefined
    forks.value = []
    chats.value = samples(name)
    drafts.value = { list: begin('projekt'), pull: begin('aenderungen') }
    if (name === 'auftrag') drafts.value.list = { ...drafts.value.list, text: 'Der Download bricht ab.', brief: withKind(newBrief(), 'fix') }
    tab.value = name === 'pull' ? 'pulls' : 'chats'
    pullOpen.value = name === 'pull'
    open.value = ['chat', 'lang', 'verknuepft', 'laeuft', 'entscheidung', 'clickdummy', 'schreiben', 'menue', 'suche'].includes(name) ? 'h1' : name === 'freigabe' ? 'h2' : undefined
    if (['neu', 'schreiben', 'auftrag'].includes(name)) void nextTick(() => composer.value?.focus())
  },
  { immediate: true }
)

const parts = useParts({ chat, run, words: w, field: () => (chat.value ? field(chat.value.entry) : undefined), entry: () => chat.value?.entry, focus: () => composer.value?.focus() })
const bottom = useEnd(() => scroller.value?.closest<HTMLElement>('.scroll'), [open, sending, parts.sent], () => parts.viewed.value?.id)
useKeptFocus(lastRead)
function field(one: DraftEntry) {
  return fields.draftFor(sessionIdFrom(one.id)!)
}
const change = (part: Partial<DraftEntry>): void => void Object.assign(current.value, part)
const own = (one: DraftEntry, text: string, files: string[]): Own => ({
  kind: 'own',
  text,
  carried: { from: undefined, files, ticket: one.ticket, items: [...one.brief.items], notes: notesOf(one.brief, w.brief), extra: briefText(one.brief, w.brief) }
})
function send(): void {
  // Danach geht die Bildschirmtastatur zu, wie heute am Handy.
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  if (chat.value) return parts.send(branchOff)
  const one = current.value
  const draft = field(one)
  const files = draft.references.flatMap((ref) => (ref.kind === 'file' ? [String(ref.entry)] : []))
  const message = own(one, draft.text, files)
  draft.text = ''
  draft.references = []
  const existing = one.to ? chats.value.find(({ row }) => row.id === one.to) : undefined
  if (existing) {
    drafts.value.list = begin('projekt')
    back()
    tab.value = 'chats'
    open.value = existing.row.id
    run.send(existing, message, true)
    return
  }
  const from = tab.value === 'pulls' ? 'pull' : 'list'
  const forked = forking.value
  sending.value = true
  sent.value = message
  timer = window.setTimeout(() => {
    remember(one)
    const title = one.name || message.text.split('\n')[0] || Object.values(one.brief.fields).find(Boolean) || w.newChat
    chats.value.unshift({ row: remoteRow(one.id, title, 'running', one.target === 'codex' ? 'codex' : 'claude', 0), entry: { ...one, name: title, brief: nextBrief(one.brief), to: undefined }, ...blank(), filled: 2, messages: [message] })
    if (forked) forks.value = forks.value.filter(({ id }) => id !== forked)
    else drafts.value[from] = begin(from === 'pull' ? 'aenderungen' : 'projekt')
    forking.value = undefined
    sending.value = false
    tab.value = 'chats'
    open.value = one.id
    run.begin(chats.value[0]!)
  }, 900)
}
function branchOff(from: Chat, at: number, message: Own): void {
  const title = message.text.split('\n')[0] ?? ''
  const base = entry({ name: title, target: from.entry.target })
  from.branches.push({ id: base.id, name: title })
  chats.value.unshift({ ...blank(), row: remoteRow(base.id, title, 'free', from.row.provider, 0), entry: base, filled: Math.round(from.filled / 2), messages: from.messages.slice(0, from.messages[at]?.kind === 'own' ? at : at + 1).map((one) => ({ ...one })), branches: [{ id: from.row.id, name: from.row.title }] })
  open.value = base.id
  run.send(chats.value[0]!, message)
}
function pull(): void {
  const one = chat.value
  if (!one) return
  const name = `#15 ${one.row.title}`
  one.changes = []
  one.messages.push({ kind: 'wake', text: w.linked.pulled(name) }, { kind: 'own', text: '', carried: { from: undefined, files: [], ticket: '', items: [`${w.find.one.pulls} ${name}`] } })
}
function show(id: string): void {
  open.value = id
}
function back(): void {
  open.value = undefined
  pullOpen.value = false
  forking.value = undefined
}
function toTab(next: Tab): void {
  if (next !== 'chats' && next !== 'pulls') return
  tab.value = next
  back()
}
function compact(): void {
  const one = chat.value
  if (!one) return
  const to = Math.min(one.filled, 6)
  one.messages.push({ kind: 'wake', text: w.find.compacted(one.filled, to) })
  one.filled = to
}
function goOn(): void {
  const title = chat.value?.row.title
  if (!title) return
  back()
  const fresh: DraftEntry = { ...begin('projekt'), from: { title, parts: ['ask', 'latest'] } }
  forks.value.unshift(fresh)
  forking.value = fresh.id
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
              <RowButton v-for="one in forks" :key="one.id" :title="one.text.split('\n')[0] || one.from?.title || w.newChat" @click="forking = one.id"><span>{{ w.draft }}</span><span>{{ w.fromShort }}</span></RowButton>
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
                :recipients="recipients"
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
            <!-- Der Kopf der App (`SessionHeader.vue`) ohne den Kreis: Den Füllstand zeigt der Ring über dem Composer (composer/10). -->
            <ScreenTop v-if="chat" :title="chat.row.title" long @back="back">
              <StateWord :look="chatLooks[chat.row.status]" :text="stateWord(chat.row, t)" role="status" />
              <span class="projekt"><NativeProviderMark :provider="chat.row.provider" /> {{ chat.row.project }}</span>
              <template #end><MenuButton :open="false" /></template>
            </ScreenTop>
            <ScreenTop v-else :title="tab === 'pulls' ? pullTitle : w.newChat" @back="back"><span>{{ sending ? w.sending : t.tabs[tab] }}</span></ScreenTop>
          </template>
          <ScreenContent :key="chat?.row.id ?? tab" chat>
            <div class="inhalt">
              <Vorschau v-if="chat && parts.viewed.value" :row="parts.viewed.value" :words="w" touch :notes="chat.entry.brief.notes" :marks="parts.marks.value" :noted="parts.noted(parts.viewed.value.id)" @write="parts.write" @note="parts.note" @accept="parts.accept(parts.viewed.value.id)" @close="parts.view(undefined)" />
              <Verlauf v-else-if="chat" :rows="chat.messages" :words="w" touch :running="chat.row.status === 'running'" :waits="chat.waits" :spot="parts.spot.value" :noted="parts.noted" :asks="!!chat.asked" @quote="parts.quote" @branch="parts.branch" @judge="parts.judge" @steer="run.steer(chat, $event)" @withdraw="parts.withdraw" @reuse="parts.add" @choose="parts.choose" @answer="parts.answer" @intent="parts.start" @decline="parts.decline" @view="parts.view" @accept="parts.accept" />
              <Verlauf v-else-if="sending && sent" :rows="[sent]" pending :words="w" touch :running="false" />
              <template v-else-if="tab === 'pulls'">
                <p>Die Anmeldung hält jetzt 30 Tage auf eigenen Geräten und 12 Stunden auf fremden.</p>
                <RowButton v-for="file in ['src/anmeldung/sitzung.ts', 'src/anmeldung/geraet.ts', 'sitzung.test.ts']" :key="file" :title="file" single plain />
              </template>
              <span ref="end"></span>
            </div>
          </ScreenContent>
          <ZumEnde v-if="chat && bottom.away.value" class="ans-ende" :label="w.toEnd" touch @click="bottom.toEnd()" />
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
                :recipients="recipients"
                :running="chat?.row.status === 'running'"
                :spot="parts.spotText.value"
                :asked="chat?.asked"
                :shows="state === 'verknuepft' ? 'files' : undefined"
                @interrupt="chat && run.interrupt(chat)"
                :intent="parts.intent.value"
                @away="parts.end"
                @goto="parts.goTo"
                @end="parts.end"
                @decide="chat && run.decide(chat, $event)"
                @release="chat?.released.push($event)"
                @open="show"
                @pull="pull"
                :menu-open="state === 'menue' || state === 'suche'"
                :typed="state === 'suche' ? 'anmeldung' : ''"
                :inside="inside"
                :filled="chat?.filled ?? 0"
                @send="send"
                @empty="send"
                @change="change"
                @compact="compact"
                @fork="goOn"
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
.projekt {
  display: flex;
  align-items: center;
  gap: 5px;
}
.inhalt:has(.vorschau) {
  height: 100%;
  box-sizing: border-box;
  padding-bottom: 8px;
}
.ans-ende {
  position: absolute;
  bottom: 8px;
  right: 12px;
}
.inhalt {
  padding-top: 8px;
}
.inhalt > p {
  margin: 0 0 12px;
  line-height: 1.5;
}
</style>
