<script setup lang="ts">
/** Der Rahmen des Clickdummys: das Handy und, außerhalb der App, das Menü „Prototyp“ mit Abläufen, Ansichten und Lagen. */
import { provideImages } from '../../../../src/renderer/src/phone/composables/use-images'
import { computed, onMounted, ref, watch } from 'vue'
import { flows, begin, reconnect } from './flows'
import { viewIds, views } from './map'
import Phone from './Phone.vue'
import BottomSheet from './parts/BottomSheet.vue'
import { followHash, here, jump, leave, reset, s } from './store'
import DesignSystem from './system/DesignSystem.vue'
import StyleGuide from './system/StyleGuide.vue'

/** Beim Bau aus dem deutschen Sprachkatalog von Nuxt UI eingesetzt. */
declare const __ZIELBILD_DE__: { code: 'de'; name: string; messages: Record<string, unknown> }
const de = __ZIELBILD_DE__
const attachments = provideImages()
watch(
  () => s.revision,
  () => attachments.forget()
)
watch(
  () => [s.is.serverMode, s.is.noInbox, s.is.noBacklog],
  () => {
    const { view } = here.value
    if ((s.is.serverMode || s.is.noInbox) && view.startsWith('I')) jump('C1')
    if (s.is.serverMode && ['E2', 'E3'].includes(view)) jump('E1')
    if (s.is.noBacklog && view.startsWith('B')) jump('C1')
  }
)

const page = ref<'phone' | 'style' | 'system'>('phone')
const open = ref(false)
const guide = ref(false)
const part = ref('flows')
const flow = ref<string>()
const active = computed(() => flows.find(({ id }) => id === flow.value))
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
    s.last = undefined
    if (s.paired) jump('H1')
  }
)
watch(
  () => s.is.offline,
  (off) => !off && reconnect()
)
function run(id: string) {
  guide.value = false
  begin(id)
  flow.value = id
  page.value = 'phone'
  open.value = false
}
function show(id: (typeof viewIds)[number]) {
  jump(id)
  flow.value = undefined
  page.value = 'phone'
  open.value = false
}
function restart() {
  if (flow.value) run(flow.value)
  else reset()
}
const pages = { style: 'Styleguide', system: 'Design-System' } as const
onMounted(() => {
  const name = location.hash.slice(1)
  if (name === 'styleguide') page.value = 'style'
  else if (name === 'design-system') page.value = 'system'
  else if (/^UC\d+$/.test(name)) run(name)
  followHash()
})
</script>

<template>
  <UApp :locale="de" :toaster="null">
    <div class="flex h-full flex-col pb-[env(safe-area-inset-bottom)] sm:items-center sm:justify-center sm:gap-3 sm:p-4">
      <div
        v-if="page === 'phone'"
        class="min-h-0 w-full flex-1 overflow-hidden sm:max-h-[844px] sm:w-[390px] sm:rounded-[2.2rem] sm:border-4 sm:border-accented"
      >
        <Phone :key="s.revision" />
      </div>
      <main v-else class="min-h-0 w-full flex-1 overflow-y-auto">
        <StyleGuide v-if="page === 'style'" /><DesignSystem v-else />
      </main>
      <footer
        aria-label="Clickdummy"
        class="flex min-h-0 w-full shrink-0 items-center gap-2 border-t-2 border-dashed border-accented bg-muted px-3 py-1 text-sm sm:w-auto sm:rounded-full sm:border-2"
      >
        <UButton size="sm" variant="ghost" icon="i-lucide-panel-bottom-open" @click="open = true">Prototyp</UButton>
        <button
          v-if="page === 'phone' && active"
          type="button"
          class="flex flex-1 items-center justify-center gap-1 text-primary"
          @click="guide = true"
        >
          <UIcon name="i-lucide-list-ordered" class="size-4" />{{ active.id }} · Schritte
        </button>
        <span v-else aria-live="polite" class="min-w-0 flex-1 text-muted">{{
          page !== 'phone' ? pages[page] : `${here.view} · ${views[here.view].name}`
        }}</span>
        <UButton v-if="page !== 'phone'" size="sm" color="neutral" variant="ghost" @click="page = 'phone'">Zum Handy</UButton>
        <UButton
          v-else
          size="sm"
          color="neutral"
          variant="ghost"
          icon="i-lucide-rotate-ccw"
          square
          aria-label="Von vorn"
          @click="restart"
        />
      </footer>
    </div>
    <BottomSheet v-if="active" v-model:open="guide" :title="active.id + ' · ' + active.title">
      <ol class="my-3 grid list-decimal gap-3 pl-5">
        <li v-for="step in active.steps" :key="step">{{ step }}</li>
      </ol>
      <p class="mb-3 text-sm text-muted">Du bist bei {{ here.view }} · {{ views[here.view].name }}</p>
      <UButton block @click="guide = false">Weiter ausprobieren</UButton>
    </BottomSheet>
    <UDrawer v-model:open="open" title="Prototyp" description="Abläufe, Ansichten und Lagen zum Ausprobieren.">
      <template #header>
        <div class="flex w-full items-center justify-between">
          <h2 class="text-lg font-bold">Prototyp</h2>
          <UButton square color="neutral" variant="ghost" icon="i-lucide-x" aria-label="Schließen" @click="open = false" />
        </div>
      </template>
      <template #body>
        <div class="mx-auto w-full max-w-2xl">
          <UTabs
            v-model="part"
            :content="false"
            :items="[
              { label: 'Abläufe', value: 'flows' },
              { label: 'Ansichten', value: 'views' },
              { label: 'Lagen', value: 'lagen' }
            ]"
          />
          <div v-if="part === 'flows'" class="mt-3 grid gap-2">
            <button
              v-for="one in flows"
              :key="one.id"
              type="button"
              class="rounded-lg border p-3 text-left hover:bg-accented"
              :class="flow === one.id ? 'border-primary' : 'border-default'"
              @click="run(one.id)"
            >
              <span class="font-semibold text-highlighted">{{ one.id }} · {{ one.title }}</span>
              <span v-for="(step, index) in one.steps" :key="step" class="mt-1 block text-sm text-muted"
                >{{ index + 1 }}. {{ step }}</span
              >
            </button>
          </div>
          <div v-else-if="part === 'views'" class="mt-3 grid gap-1 sm:grid-cols-2">
            <button
              v-for="id in viewIds"
              :key="id"
              type="button"
              class="flex min-h-11 items-center gap-2 rounded-lg px-3 text-left hover:bg-accented"
              @click="show(id)"
            >
              <span class="w-7 font-mono text-sm text-dimmed">{{ id }}</span><span class="min-w-0 flex-1">{{ views[id].name }}</span
              ><span class="text-sm text-muted">{{ views[id].stand }}</span>
            </button>
          </div>
          <div v-else class="mt-3 grid gap-2 px-2">
            <UButton v-if="s.paired" color="error" variant="outline" @click="((open = false), leave('Z3'))"
              >Zugriff entziehen</UButton
            ><USwitch v-for="one in conditions" :key="one.key" v-model="s.is[one.key]" :label="one.label" />
          </div>
          <div class="mt-5 grid grid-cols-2 gap-2">
            <UButton color="neutral" variant="outline" @click="((page = 'style'), (open = false))">Styleguide</UButton>
            <UButton color="neutral" variant="outline" @click="((page = 'system'), (open = false))">Design-System</UButton>
          </div>
        </div>
      </template>
    </UDrawer>
  </UApp>
</template>
