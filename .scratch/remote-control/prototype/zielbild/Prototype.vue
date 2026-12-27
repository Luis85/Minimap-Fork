<script setup lang="ts">
/** Der Rahmen des Clickdummys: das Handy und, außerhalb der App, das Menü „Prototyp“ mit Abläufen, Ansichten und Lagen. */
import { provideImages } from '../../../../src/renderer/src/phone/composables/use-images'
import { computed, nextTick, onMounted, ref, toRef, useTemplateRef, watch, watchPostEffect } from 'vue'
import { inPreview, packaged } from './edition-file'
import { inSetup } from './first-project'
import { flows, openArchiveExample, reconnect } from './flows'
import OutcomeSample from './parts/OutcomeSample.vue'
import ReviewSheet from './ReviewSheet.vue'
import { active, finished, position, rating, ratingNames, reached, records, recovery, reviewed, startFlow, task } from './review'
import { viewIds, views } from './map'
import Phone from './Phone.vue'
import BottomSheet from './parts/BottomSheet.vue'
import { followHash, here, jump, leave, pullOf, reset, s } from './store'
import DesignSystem from './system/DesignSystem.vue'
import StyleGuide from './system/StyleGuide.vue'

// Auch außerhalb des Erststarts kommt der GitHub-Ausgang aus der Prüfhilfe am Rand.
const sample = computed(() => {
  if (
    here.value.view !== 'B2' ||
    s.first?.request === here.value.id ||
    !s.paired ||
    s.is.noBacklog ||
    s.is.noGit ||
    s.is.noProjects
  )
    return
  const pull = pullOf(here.value.id)
  return pull?.number && pull.phase !== 'done' && pull.project === s.project ? pull : undefined
})

/** Beim Bau aus dem deutschen Sprachkatalog von Nuxt UI eingesetzt. */
declare const __ZIELBILD_DE__: { code: 'de'; name: string; messages: Record<string, unknown> }
const de = __ZIELBILD_DE__
const attachments = provideImages()
watch(
  () => s.revision,
  () => attachments.forget()
)

const page = toRef(s, 'catalog')
const open = ref(false)
const guide = useTemplateRef<InstanceType<typeof ReviewSheet>>('guide')
const part = ref('flows')
const dirty = ref(false)
const prompt = ref(false)
const nextFlow = ref<string>()
const targetView = ref<(typeof viewIds)[number]>()
const studioWork = computed(() =>
  s.pulls.some(
    ({ id, studio }) =>
      studio &&
      (id !== 'p386' ||
        studio.jobs.length ||
        studio.editions.some((item) => item.decision || item.review?.trim()) ||
        Object.values(studio.drafts).some((draft) => draft.observed.trim() || draft.proposal.trim()))
  )
)
const hasWork = () => dirty.value || active.value || attachments.images.size || attachments.files.size || studioWork.value
const previous = computed(() => reached.value > 0 && !finished.value)
const promptAction = computed(() => {
  if (targetView.value) return targetView.value + ' öffnen'
  if (nextFlow.value === 'Archiv') return 'Karte mit 100 Chats öffnen'
  if (nextFlow.value === 'Start' && active.value?.id !== 'Start') return 'Erststart ausprobieren'
  if (nextFlow.value && nextFlow.value !== active.value?.id) return nextFlow.value + ' starten'
  return 'Neu starten'
})
const reviewIndex = computed(() => Math.max(0, reached.value - 1))
const nextFlowId = computed(() => {
  const index = flows.findIndex((one) => one.id === active.value?.id)
  const next = flows[index + 1]?.id
  return index < 0 || (inPreview && next === 'Studio') ? undefined : next
})
let afterMenu: (() => void) | undefined
function closeMenuThen(action: () => void) {
  afterMenu = action
  open.value = false
}
function menuClosed() {
  const action = afterMenu
  afterMenu = undefined
  action?.()
}
function run(id?: string, explain = false) {
  prompt.value = false
  startFlow(id === 'Archiv' ? undefined : id)
  if (id === 'Archiv') openArchiveExample()
  else if (!id) reset()
  dirty.value = false
  page.value = 'phone'
  if (explain && active.value) void nextTick(() => guide.value?.showTask())
}
function requestRun(id?: string) {
  targetView.value = undefined
  nextFlow.value = id
  if (hasWork()) prompt.value = true
  else run(id, true)
}
function choose(id: string) {
  closeMenuThen(() => {
    if (active.value?.id === id) {
      page.value = 'phone'
      guide.value?.showTask()
    } else requestRun(id)
  })
}
const conditions = [
  { key: 'offline', label: 'Getrennt' },
  { key: 'newVersion', label: 'Neue Fassung der Seite' },
  { key: 'noProjects', label: 'Kein Projekt freigegeben' },
  { key: 'refuseOpen', label: 'Projekt öffnet nicht' },
  { key: 'canStart', label: 'Recht „Sessions starten“' },
  { key: 'canApprove', label: 'Recht „Freigaben und Terminaleingaben“' },
  { key: 'serverMode', label: 'Rechner ohne Fenster (#384)' },
  { key: 'noInbox', label: 'Inbox aus' },
  { key: 'noBacklog', label: 'Backlog aus' },
  { key: 'noGit', label: 'Ordner ohne Git' },
  { key: 'noGitHubAccount', label: 'Kein GitHub-Konto' },
  { key: 'changedBase', label: 'PR-Basis hat sich geändert' },
  { key: 'unclearSend', label: 'GitHub antwortet nicht' }
] as const
watch(
  () => s.is.noProjects,
  (empty) => {
    if (!empty) return
    s.project = undefined
    s.target = undefined
    s.treeHistory = {}
    s.maps = {}
    s.mapView = undefined
    s.mapFocus = ''
    s.mapPick = undefined
    s.last = undefined
    if (s.paired) jump('H1')
  }
)
watch(
  () => [s.is.offline, s.is.noGit],
  ([offline]) => !offline && reconnect()
)
function visit(id: (typeof viewIds)[number]) {
  prompt.value = false
  startFlow()
  if (s.first) reset()
  jump(id)
  if (id.startsWith('Z')) dirty.value = false
  page.value = 'phone'
}
function show(id: (typeof viewIds)[number]) {
  closeMenuThen(() => {
    if ((s.first || id.startsWith('Z')) && hasWork()) {
      targetView.value = id
      prompt.value = true
    } else visit(id)
  })
}
const pages = { style: 'Styleguide', system: 'Design-System' } as const
onMounted(() => {
  const name = location.hash.slice(1)
  if (packaged && (inPreview || !name)) {
    if (packaged.flow || packaged.open === 'R0') run(packaged.flow ?? 'Start')
    else jump(packaged.open)
  } else if (name === 'styleguide') page.value = 'style'
  else if (name === 'design-system') page.value = 'system'
  else if (name === 'C2=archiv') run('Archiv')
  else if (!name || name === 'Start') run('Start')
  else if (name === 'Studio' || /^UC\d+$/.test(name)) run(name)
  if (!inPreview) followHash()
  else
    window.addEventListener('message', (event) => {
      if (event.source === window.parent && event.data === 'minimap:options') open.value = true
    })
})
// Nur die Kennung und der aktuelle Prüfschritt verlassen das isolierte Beispiel.
if (inPreview)
  onMounted(() =>
    watchPostEffect(() => {
      window.parent.postMessage(
        {
          kind: 'minimap:page',
          page: inSetup.value ? 'R0' : here.value.view,
          flow: active.value?.id,
          step: active.value ? position.value + 1 : undefined,
          finished: finished.value
        },
        '*'
      )
    })
  )
</script>

<template>
  <UApp :locale="de" :toaster="null">
    <div class="workshop flex h-full flex-col pb-[env(safe-area-inset-bottom)] sm:items-center sm:justify-center sm:gap-3 sm:p-4">
      <div v-if="page === 'phone'" class="flex min-h-0 w-full flex-1 justify-center gap-8 sm:max-h-[844px]">
        <div
          class="min-w-0 w-full overflow-hidden sm:w-[390px] sm:rounded-[2.2rem] sm:border-4 sm:border-accented"
          @input.capture="dirty = true"
          @change.capture="dirty = true"
        >
          <Phone :key="s.revision" @examples="run()" />
        </div>
        <aside v-if="active && task" class="hidden w-[332px] shrink-0 overflow-y-auto py-6 pr-3 lg:block" aria-label="Prüfablauf">
          <h2 class="text-xl font-bold text-highlighted">{{ active.id }} · {{ active.title }}</h2>
          <div class="my-4 grid gap-2 border-y border-accented py-4">
            <p aria-live="polite" aria-atomic="true" class="font-semibold" :class="finished ? 'text-success' : 'text-primary'">
              {{ finished ? 'Ablauf geschafft' : 'Schritt ' + (position + 1) + ' von ' + active.steps.length }}
            </p>
            <p>{{ finished ? task.outcome : task.goal }}</p>
            <p v-if="finished" class="font-semibold">{{ active.question }}</p>
            <UButton v-if="finished && nextFlowId" block trailing-icon="i-lucide-arrow-right" @click="requestRun(nextFlowId)"
              >Weiter mit {{ nextFlowId }}</UButton
            >
            <OutcomeSample v-if="!finished && task.view === 'R7'" />
            <template v-if="recovery">
              <p role="status" class="text-warning">{{ recovery.message }}</p>
              <UButton block variant="soft" @click="guide?.showTask()">Anderen Weg prüfen</UButton>
            </template>
            <details v-else-if="!finished" :key="position" class="text-primary">
              <summary class="cursor-pointer py-3">Tipp anzeigen</summary>
              {{ task.hint }}
            </details>
            <UButton
              variant="soft"
              :icon="previous ? 'i-lucide-undo-2' : 'i-lucide-pencil-line'"
              :aria-description="previous ? 'Zuletzt erreichter Schritt' : undefined"
              @click="guide?.showTask(reviewIndex, true)"
              >Schritt {{ reviewIndex + 1 }} bewerten</UButton
            >
          </div>
          <ol class="divide-y divide-default">
            <li v-for="(step, i) of active.steps" :key="step.title">
              <button
                type="button"
                class="flex w-full items-center gap-3 text-left text-sm"
                :aria-current="i === position && !finished ? 'step' : undefined"
                @click="guide?.showTask(i)"
              >
                <span v-if="i < reached" class="grid size-5 place-items-center text-success"
                  ><UIcon name="i-lucide-check" class="size-5" /><span class="sr-only">Schritt {{ i + 1 }} erreicht</span></span
                >
                <span v-else class="w-5 text-center text-muted">{{ i + 1 }}</span>
                <span class="min-w-0 flex-1" :class="i === position && !finished && 'font-bold text-primary'">{{
                  step.title
                }}</span>
                <span v-if="rating(active, i) !== 'open'" :class="rating(active, i) === 'change' ? 'text-warning' : 'text-muted'">{{
                  ratingNames[rating(active, i)]
                }}</span>
              </button>
            </li>
          </ol>
          <UButton block variant="ghost" class="mt-3" @click="guide?.showOverview()">Auswertung · {{ records.length }}</UButton>
        </aside>
      </div>
      <main v-else class="min-h-0 w-full flex-1 overflow-y-auto">
        <StyleGuide v-if="page === 'style'" /><DesignSystem v-else />
      </main>
      <footer
        v-if="(!inPreview && here.view !== 'B9') || active || page !== 'phone'"
        :class="{ 'with-guide': page === 'phone' && active }"
        aria-label="Clickdummy"
        class="toolbar flex w-full shrink-0 items-center gap-1 border-t border-dashed border-accented bg-muted px-2 py-1 text-sm sm:w-[390px] sm:rounded-xl sm:border"
      >
        <UButton
          size="sm"
          variant="ghost"
          icon="i-lucide-panel-bottom-open"
          :square="!!active"
          aria-label="Prototyp"
          @click="open = true"
          ><span v-if="!active" class="menu-name">Prototyp</span></UButton
        >
        <template v-if="page === 'phone' && active && task">
          <button
            type="button"
            :data-flow="active.id"
            :data-reached="reached"
            :data-complete="finished"
            class="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-1 text-left"
            :aria-description="finished ? 'Auswertung und nächster Ablauf' : 'Aufgabe mit Tipp öffnen'"
            @click="guide?.showTask()"
          >
            <span aria-live="polite" aria-atomic="true" class="min-w-0 flex-1 leading-tight">
              <span class="block text-muted">{{ active.id }} · {{ position + 1 }}/{{ active.steps.length }}</span>
              <strong class="block" :class="finished ? 'text-success' : recovery ? 'text-warning' : 'text-primary'">{{
                finished ? 'Ablauf geschafft' : recovery ? 'Anderer Weg' : task.title
              }}</strong>
            </span>
            <UIcon name="i-lucide-chevron-up" class="size-4 shrink-0 text-muted" />
          </button>
          <span class="hidden min-w-0 flex-1 text-muted lg:block">{{
            inSetup ? 'R0 · Einrichtung' : here.view + ' · ' + views[here.view].name
          }}</span>
          <UButton
            class="lg:hidden"
            size="sm"
            color="neutral"
            variant="soft"
            :icon="previous ? 'i-lucide-undo-2' : 'i-lucide-pencil-line'"
            :aria-description="previous ? 'Zuletzt erreichter Schritt' : undefined"
            :aria-label="'Schritt ' + (reviewIndex + 1) + ' bewerten'"
            @click="guide?.showTask(reviewIndex, true)"
          >
            <span class="menu-name">{{ reviewIndex + 1 }} bewerten</span>
          </UButton>
        </template>
        <span v-else aria-live="polite" class="min-w-0 flex-1 text-muted">{{
          page !== 'phone' ? pages[page] : here.view + ' · ' + views[here.view].name
        }}</span>
        <UButton v-if="page !== 'phone'" size="sm" color="neutral" variant="ghost" @click="page = 'phone'">Zum Handy</UButton>
        <UButton
          v-else-if="!active"
          size="sm"
          color="neutral"
          variant="ghost"
          icon="i-lucide-rotate-ccw"
          square
          aria-label="Von vorn"
          @click="requestRun()"
        />
      </footer>
    </div>
    <ReviewSheet ref="guide" @run="requestRun" @restart="requestRun(active?.id)" />
    <BottomSheet
      v-model:open="prompt"
      test-menu
      :title="promptAction + '?'"
      :description="
        studioWork
          ? 'Der Neustart löscht auch Entwürfe, App-Rückmeldungen und Abnahmen am Beispiel-PR. Die sichtbare Fassung kannst du vorher im Studio als HTML sichern. Die Auswertung der Prüfhilfe bleibt erhalten.'
          : 'Die Beispieldaten werden zurückgesetzt. Texte und Anhänge im Handy gehen verloren. Bewertungen und Notizen bleiben erhalten.'
      "
    >
      <div class="grid gap-2">
        <UButton block color="neutral" variant="outline" @click="prompt = false">Abbrechen</UButton>
        <UButton block @click="targetView ? visit(targetView) : run(nextFlow, true)">{{ promptAction }}</UButton>
      </div>
    </BottomSheet>
    <UDrawer
      v-model:open="open"
      @after:leave="menuClosed"
      title="Prototyp"
      description="Abläufe, Ansichten und Lagen zum Ausprobieren."
      :ui="{ title: 'text-lg font-bold', description: 'sr-only', header: 'items-center' }"
      :close="{ square: true, 'aria-label': 'Schließen' }"
      close-icon="i-lucide-x"
    >
      <template #body>
        <div id="prototype-menu" class="mx-auto w-full max-w-2xl">
          <UTabs
            v-model="part"
            :content="false"
            :items="[
              { label: 'Abläufe', value: 'flows' },
              { label: 'Ansichten', value: 'views' },
              { label: 'Lagen', value: 'lagen' }
            ]"
          />
          <div v-if="part === 'flows'" class="mt-3">
            <UButton block icon="i-lucide-notebook-text" variant="soft" @click="closeMenuThen(() => guide?.showOverview())"
              >Auswertung · {{ records.length }}</UButton
            >
            <p class="my-2 text-sm text-muted">Wähle einen Ablauf. Jede Aufgabe hat einen Tipp.</p>
            <div class="divide-y divide-default">
              <button
                v-for="one in flows.filter((item) => !inPreview || item.id !== 'Studio')"
                :key="one.id"
                type="button"
                class="flow-choice flex w-full items-center gap-2 py-2 text-left"
                :aria-current="active?.id === one.id ? 'true' : undefined"
                @click="choose(one.id)"
              >
                <span class="w-11 shrink-0 text-sm font-semibold text-primary">{{ one.id }}</span>
                <span class="min-w-0 flex-1">
                  <strong class="block text-[length:var(--phone-text)]">{{ one.title }}</strong>
                  <span class="block text-sm text-muted"
                    >{{ active?.id === one.id ? 'Fortsetzen · ' : ''
                    }}{{
                      reviewed(one) ? reviewed(one) + ' von ' + one.steps.length + ' bewertet' : one.steps.length + ' Schritte'
                    }}</span
                  >
                </span>
                <UIcon name="i-lucide-chevron-right" class="size-5 shrink-0 text-muted" />
              </button>
            </div>
          </div>
          <div v-else-if="part === 'views'" class="mt-3 grid gap-1 sm:grid-cols-2">
            <button
              v-for="id in viewIds.filter((item) => !inPreview || item !== 'B9')"
              :key="id"
              type="button"
              class="view-choice flex min-h-11 items-center gap-2 rounded-lg px-3 text-left"
              @click="show(id)"
            >
              <span class="w-7 font-mono text-sm text-dimmed">{{ id }}</span><span class="min-w-0 flex-1">{{ views[id].name }}</span
              ><span class="text-sm text-muted">{{ views[id].stand }}</span>
            </button>
          </div>
          <div v-else class="mt-3 grid gap-2 px-2">
            <OutcomeSample v-if="sample" :sample="sample" class="mb-3" @received="open = false" />
            <UButton
              block
              color="neutral"
              variant="outline"
              icon="i-lucide-workflow"
              @click="closeMenuThen(() => requestRun('Archiv'))"
              >Karte mit 100 Chats</UButton
            >
            <UButton v-if="s.paired" color="error" variant="outline" @click="((open = false), leave('Z3'))"
              >Zugriff entziehen</UButton
            ><USwitch v-if="here.view === 'Z1'" v-model="s.is.qr" label="QR-Code am iPhone" /><USwitch
              v-for="one in conditions"
              :key="one.key"
              v-model="s.is[one.key]"
              :label="one.label"
            />
          </div>
          <div class="mt-5 grid grid-cols-2 gap-2">
            <UButton
              v-if="active"
              class="col-span-full"
              color="neutral"
              variant="outline"
              icon="i-lucide-rotate-ccw"
              @click="closeMenuThen(() => requestRun(active?.id))"
              >Ablauf neu starten</UButton
            >
            <UButton color="neutral" variant="outline" @click="((page = 'style'), (open = false))">Styleguide</UButton>
            <UButton color="neutral" variant="outline" @click="((page = 'system'), (open = false))">Design-System</UButton>
          </div>
        </div>
      </template>
    </UDrawer>
  </UApp>
</template>

<style scoped>
.toolbar {
  max-height: 23dvh;
  overflow-y: auto;
}
@media (min-width: 64rem) {
  .toolbar.with-guide {
    translate: -182px 0;
  }
  .toolbar.with-guide [data-flow] {
    display: none;
  }
}
@media (18rem <= width < 22rem) {
  .toolbar.with-guide {
    gap: 0;
    padding-inline: 4px;
  }
  .toolbar.with-guide [data-flow] {
    gap: 4px;
  }
}
@media (width < 18rem) {
  .toolbar .menu-name {
    display: none;
  }
  .toolbar {
    padding: 2px 6px;
  }
  .toolbar [data-flow] strong {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  .toolbar [data-flow] > span:last-child {
    display: none;
  }
  .toolbar :is([data-flow], [aria-live]) {
    font-size: 0.75rem;
  }
  .toolbar > span[aria-live] {
    max-height: 60px;
    overflow-y: auto;
  }
}
</style>
