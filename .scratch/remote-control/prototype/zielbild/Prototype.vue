<script setup lang="ts">
/** Der Rahmen des Clickdummys: das Handy und, außerhalb der App, das Menü „Prototyp“ mit Abläufen, Ansichten und Lagen. */
import { provideImages } from '../../../../src/renderer/src/phone/composables/use-images'
import { computed, onMounted, ref, watch } from 'vue'
import { flows, begin, reconnect } from './flows'
import { viewIds, views } from './map'
import Phone from './Phone.vue'
import { followHash, here, jump, reset, s } from './store'
import DesignSystem from './system/DesignSystem.vue'
import StyleGuide from './system/StyleGuide.vue'

/** Beim Bau aus dem deutschen Sprachkatalog von Nuxt UI eingesetzt. */
declare const __ZIELBILD_DE__: { code: 'de'; name: string; messages: Record<string, unknown> }
const de = __ZIELBILD_DE__
provideImages()

const page = ref<'phone' | 'style' | 'system'>('phone')
const open = ref(false)
const part = ref('flows')
const flow = ref<string>()
const active = computed(() => flows.find(({ id }) => id === flow.value))
const conditions = [
  { key: 'offline', label: 'Getrennt' },
  { key: 'newVersion', label: 'Neue Fassung der Seite' },
  { key: 'canStart', label: 'Recht „Sessions starten“' },
  { key: 'canApprove', label: 'Recht „Freigaben und Terminaleingaben“' },
  { key: 'serverMode', label: 'Rechner ohne Fenster (#384)' },
  { key: 'noGit', label: 'Ordner ohne Git' },
  { key: 'noGitHubAccount', label: 'Kein GitHub-Konto' },
  { key: 'unclearSend', label: 'GitHub antwortet nicht' }
] as const
watch(() => s.is.offline, (off) => !off && reconnect())
function run(id: string) {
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
    <div class="flex h-full flex-col sm:items-center sm:justify-center sm:gap-3 sm:p-4">
      <div v-if="page === 'phone'" class="min-h-0 w-full flex-1 overflow-hidden sm:max-h-[844px] sm:w-[390px] sm:rounded-[2.2rem] sm:border-4 sm:border-accented">
        <Phone />
      </div>
      <div v-else class="min-h-0 w-full flex-1 overflow-y-auto"><StyleGuide v-if="page === 'style'" /><DesignSystem v-else /></div>
      <div class="flex w-full shrink-0 items-center gap-2 border-t-2 border-dashed border-accented bg-muted px-3 py-1 text-sm sm:w-auto sm:rounded-full sm:border-2">
        <UButton size="sm" variant="ghost" icon="i-lucide-panel-bottom-open" @click="open = true">Prototyp</UButton>
        <span class="min-w-0 flex-1 truncate text-muted">{{ page !== 'phone' ? pages[page] : active ? active.title : `${here.view} · ${views[here.view].name}` }}</span>
        <UButton v-if="page !== 'phone'" size="sm" color="neutral" variant="ghost" @click="page = 'phone'">Zum Handy</UButton>
        <UButton v-else size="sm" color="neutral" variant="ghost" icon="i-lucide-rotate-ccw" square aria-label="Von vorn" @click="restart" />
      </div>
    </div>
    <UDrawer v-model:open="open" title="Prototyp" description="Nicht Teil der App: Abläufe, Ansichten und Lagen zum Ausprobieren.">
      <template #body>
        <div class="mx-auto w-full max-w-2xl">
          <UTabs v-model="part" :content="false" :items="[{ label: 'Abläufe', value: 'flows' }, { label: 'Ansichten', value: 'views' }, { label: 'Lagen', value: 'lagen' }]" />
          <div v-if="part === 'flows'" class="mt-3 grid gap-2">
            <button v-for="one in flows" :key="one.id" type="button" class="rounded-lg border p-3 text-left hover:bg-accented" :class="flow === one.id ? 'border-primary' : 'border-default'" @click="run(one.id)">
              <span class="font-semibold text-highlighted">{{ one.title }}</span>
              <span v-for="(step, index) in one.steps" :key="step" class="mt-1 block text-sm text-muted">{{ index + 1 }}. {{ step }}</span>
            </button>
          </div>
          <div v-else-if="part === 'views'" class="mt-3 grid gap-1 sm:grid-cols-2">
            <button v-for="id in viewIds" :key="id" type="button" class="flex min-h-11 items-center gap-2 rounded-lg px-3 text-left hover:bg-accented" @click="show(id)">
              <span class="w-7 font-mono text-sm text-dimmed">{{ id }}</span><span class="min-w-0 flex-1 truncate">{{ views[id].name }}</span><span class="text-sm text-muted">{{ views[id].stand }}</span>
            </button>
          </div>
          <div v-else class="mt-3 px-2"><USwitch v-for="one in conditions" :key="one.key" v-model="s.is[one.key]" :label="one.label" /></div>
          <div class="mt-5 grid grid-cols-2 gap-2">
            <UButton color="neutral" variant="outline" @click="((page = 'style'), (open = false))">Styleguide</UButton>
            <UButton color="neutral" variant="outline" @click="((page = 'system'), (open = false))">Design-System</UButton>
          </div>
        </div>
      </template>
    </UDrawer>
  </UApp>
</template>
