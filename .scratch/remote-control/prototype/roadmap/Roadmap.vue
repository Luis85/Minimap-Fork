<script setup lang="ts">
/** Entwurf (remote-control/569): „Roadmap“ als dritte Ansicht im Backlog. Rahmen, Zeilen, Blatt und Auswahl sind die der Handyseite. */
import UButton from '@nuxt/ui/components/Button.vue'
import { ChevronDown, ChevronRight, ChevronsDownUp, FileQuestionMark, FileWarning, Gift, GitPullRequest, Hourglass, Lightbulb, Map, RefreshCw } from '@lucide/vue'
import { computed, ref, watch } from 'vue'
import { useClickdummy } from '@clickdummy/kit'
import { currentLanguage } from '@src/renderer/src/composables/use-i18n'
import PhoneFrame from '@src/renderer/src/phone/components/frame/PhoneFrame.vue'
import BottomSheet from '@src/renderer/src/phone/components/frame/BottomSheet.vue'
import ScreenContent from '@src/renderer/src/phone/components/frame/ScreenContent.vue'
import ScreenTop from '@src/renderer/src/phone/components/frame/ScreenTop.vue'
import ScreenView from '@src/renderer/src/phone/components/frame/ScreenView.vue'
import TabBar from '@src/renderer/src/phone/components/navigation/TabBar.vue'
import FilterChip from '@src/renderer/src/phone/components/ui/FilterChip.vue'
import GroupTitle from '@src/renderer/src/phone/components/ui/GroupTitle.vue'
import RowButton from '@src/renderer/src/phone/components/ui/RowButton.vue'
import SheetFact from '@src/renderer/src/phone/components/ui/SheetFact.vue'
import SheetGroup from '@src/renderer/src/phone/components/ui/SheetGroup.vue'
import ViewEmpty from '@src/renderer/src/phone/components/ui/ViewEmpty.vue'
import { useRemoteText } from '@src/renderer/src/phone/composables/use-remote-text'
import 'virtual:phone-ui'
import '@src/renderer/src/phone/phone.css'
import './entwurf.css'
import type { Undertaking } from './lesen'
import { nameVon, release as planned, roadmap, standVon, wartetAuf, type Stand } from './daten'
import { texts } from './texte'

type View = 'work' | 'features' | 'roadmap'
// Die Handyseite trägt das dunkle Design an `html` (phone/index.html).
document.documentElement.classList.add('dark')
const { state, isOn } = useClickdummy()
const t = useRemoteText()
const language = currentLanguage()
const w = texts[language]
const broken = isOn('fehlt') || isOn('unlesbar')
const release = isOn('ohne-release') ? undefined : planned

const view = ref<View>('roadmap')
const shown = ref<Undertaking>()
const notShown = ref(true)
const views = computed(() => [
  { value: 'work' as const, name: t.value.pulls.views.work },
  { value: 'features' as const, name: t.value.pulls.views.features },
  { value: 'roadmap' as const, name: w.roadmap }
])
const icons = { work: GitPullRequest, features: Gift, roadmap: Map }
watch(
  state,
  (name) => {
    view.value = name === 'arbeit' ? 'work' : 'roadmap'
    shown.value = name === 'release' ? release : name === 'vorhaben' ? roadmap[0] : undefined
  },
  { immediate: true }
)

/** Was oben als nächstes Release steht, steht darunter nicht noch einmal. */
const groups = (['Jetzt', 'Danach', 'Später'] as const).map((horizon) => ({
  title: w.horizons[horizon],
  items: roadmap.filter((one) => one.horizont === horizon && one !== release)
}))
const excluded = roadmap.filter(({ horizont }) => horizont === 'Nicht')

const built = ({ abnahme, fertig }: Stand): number => abnahme + fertig
function progressWord(one: Undertaking): string {
  const now = standVon(one)
  if (!now) return w.noTickets
  if (isOn('zahlen')) return t.value.pulls.progress.built({ built: built(now), total: now.gesamt })
  if (built(now) + now.bau === 0) return w.notStarted
  return built(now) === now.gesamt ? w.allBuilt : w.inWork
}
const decidedWord = ({ entschieden }: Undertaking): string => (entschieden ? w.decided : w.proposal)
function decision({ entschieden }: Undertaking): { value: string; note?: string } {
  const [day, who] = entschieden.split(' · ')
  if (!day || !who) return { value: w.proposal }
  return { value: new Date(day).toLocaleDateString(language, { day: 'numeric', month: 'long', year: 'numeric' }), note: who }
}
/** Unter dem Titel: Stand und Entscheidung; `ruhig` nennt nur, was vom Üblichen abweicht. */
function rowWords(one: Undertaking): string[] {
  const words = one.horizont === 'Nicht' ? [decidedWord(one)] : [progressWord(one), decidedWord(one)]
  return isOn('ruhig') ? words.filter((word) => word !== w.inWork && word !== w.decided) : words
}
const waitsFor = (one: Undertaking): string | undefined => wartetAuf[one.titel]?.[language]
const work = [
  { title: 'Roadmap im Backlog zeigen', note: 'Entwurf' },
  { title: 'Tickets am Handy schreiben', note: 'Offen' },
  { title: 'Übergaben zwischen Factories', note: 'In Arbeit' }
]
</script>

<template>
  <PhoneFrame :wide="false" :detail="false" :closed="false">
    <template #list>
      <ScreenView>
        <template #header>
          <ScreenTop title="Minimap" root>
            <span>{{ t.tabs.pulls }}</span>
            <template #end>
              <UButton :icon="ChevronsDownUp" color="neutral" variant="ghost" square :aria-label="t.pulls.foldAll" :disabled="view === 'roadmap'" />
              <UButton :icon="RefreshCw" color="neutral" variant="ghost" square :aria-label="w.refresh" />
              <UButton :icon="Lightbulb" color="neutral" variant="ghost" square :aria-label="t.newIdea" />
            </template>
          </ScreenTop>
          <div class="chips" role="group" :aria-label="t.pulls.filter.name">
            <FilterChip always named :label="t.pulls.views.name" :value="view" :options="views" @pick="view = $event ?? 'work'">
              <template #icon><component :is="icons[view]" :size="16" aria-hidden="true" /></template>
            </FilterChip>
          </div>
        </template>
        <ScreenContent :key="view">
          <template v-if="view !== 'roadmap'">
            <RowButton v-for="one in work" :key="one.title" :title="one.title"><span>{{ one.note }}</span></RowButton>
          </template>
          <ViewEmpty v-else-if="broken" role="alert" :icon="isOn('fehlt') ? FileQuestionMark : FileWarning" :title="isOn('fehlt') ? w.missing : w.unread" text="docs/ueberblick/roadmap.md">
            <UButton v-if="!isOn('fehlt')" color="neutral" variant="outline">{{ t.retry }}</UButton>
          </ViewEmpty>
          <template v-else>
            <section v-if="release" class="pt-1" :aria-label="w.nextRelease">
              <h2 class="m-0 mb-1 px-3 text-sm font-semibold text-muted">{{ w.nextRelease }}</h2>
              <button
                type="button"
                class="block w-full cursor-pointer rounded-xl border-0 bg-muted px-3.5 py-3 text-left text-default ring ring-accented ring-inset"
                @click="shown = release"
              >
                <span class="flex items-baseline justify-between gap-3">
                  <span class="min-w-0 text-[17px] font-semibold wrap-anywhere text-highlighted">{{ release.titel }}</span>
                </span>
                <progress
                  class="mt-2.5 block h-2 w-full appearance-none overflow-hidden rounded-full border-0 bg-accented [&::-moz-progress-bar]:bg-success [&::-webkit-progress-bar]:bg-transparent [&::-webkit-progress-value]:bg-success"
                  :value="built(standVon(release)!)"
                  :max="standVon(release)!.gesamt"
                  aria-hidden="true"
                />
                <span class="mt-1.5 flex flex-wrap gap-x-2.5 text-sm text-muted tabular-nums">
                  <span>{{ t.pulls.progress.built({ built: built(standVon(release)!), total: standVon(release)!.gesamt }) }}</span>
                  <span>{{ decidedWord(release) }}</span>
                </span>
                <span v-if="waitsFor(release)" class="mt-2 flex items-start gap-1.5 text-sm">
                  <Hourglass class="mt-0.5 size-4 flex-none text-muted" aria-hidden="true" />
                  <span class="min-w-0 wrap-anywhere">{{ w.waitsFor }} {{ waitsFor(release) }}</span>
                </span>
              </button>
            </section>
            <section v-for="group in groups" :key="group.title" :aria-label="group.title">
              <GroupTitle>{{ group.title }}</GroupTitle>
              <RowButton v-for="one in group.items" :key="one.titel" :title="one.titel" @click="shown = one">
                <template v-if="rowWords(one).length" #default>
                  <span v-for="word in rowWords(one)" :key="word" class="flex-none">{{ word }}</span>
                </template>
              </RowButton>
            </section>
            <section class="pt-3" :aria-label="w.horizons.Nicht">
              <UButton
                color="neutral"
                variant="ghost"
                class="w-full justify-between px-3 text-sm text-muted"
                :aria-expanded="!notShown"
                :trailing-icon="notShown ? ChevronRight : ChevronDown"
                @click="notShown = !notShown"
                >{{ w.horizons.Nicht }} · {{ excluded.length }}</UButton
              >
              <template v-if="!notShown">
                <RowButton v-for="one in excluded" :key="one.titel" :title="one.titel" @click="shown = one">
                  <template v-if="rowWords(one).length" #default>
                    <span>{{ rowWords(one)[0] }}</span>
                  </template>
                </RowButton>
              </template>
            </section>
          </template>
        </ScreenContent>
      </ScreenView>
    </template>
    <template #view><span /></template>
    <template #navigation>
      <TabBar tab="pulls" :waiting="{ chats: 2, pulls: 0, inbox: 1 }" :offered="{ inbox: true, pulls: true }" />
    </template>
  </PhoneFrame>
  <BottomSheet v-if="shown" :key="shown.titel" :title="shown.titel" :note="w.horizons[shown.horizont]" @close="shown = undefined">
    <div class="px-4 pt-2">
      <section class="text-[15px] leading-relaxed">
        <h3 class="m-0 mb-1 text-sm font-medium text-muted">{{ w.why }}</h3>
        <p class="m-0 wrap-anywhere">{{ shown.warum }}</p>
        <template v-if="shown.fertigWenn">
          <h3 class="m-0 mt-4 mb-1 text-sm font-medium text-muted">{{ w.doneWhen }}</h3>
          <p class="m-0 wrap-anywhere">{{ shown.fertigWenn }}</p>
        </template>
      </section>
      <SheetGroup :title="w.state" class="mt-5!">
        <dl class="m-0 divide-y divide-default">
          <SheetFact v-if="waitsFor(shown)" :name="w.waitsFor" :value="waitsFor(shown)" />
          <SheetFact :name="w.decided" v-bind="decision(shown)" />
          <template v-if="standVon(shown)">
            <SheetFact :name="w.openTickets" :value="String(standVon(shown)!.gesamt - built(standVon(shown)!) - standVon(shown)!.bau)" />
            <SheetFact :name="w.inWork" :value="String(standVon(shown)!.bau)" />
            <SheetFact :name="w.toAccept" :value="String(standVon(shown)!.abnahme)" />
            <SheetFact :name="w.closed" :value="String(standVon(shown)!.fertig)" />
          </template>
          <SheetFact v-else-if="shown.horizont !== 'Nicht'" :name="w.tickets" :value="w.none" />
        </dl>
      </SheetGroup>
      <SheetGroup v-if="shown.verweise.length" :title="w.belongs">
        <div v-for="v in shown.verweise" :key="v" class="py-2 text-[15px] wrap-anywhere">{{ nameVon(v, language === 'de') }}</div>
      </SheetGroup>
    </div>
  </BottomSheet>
</template>
