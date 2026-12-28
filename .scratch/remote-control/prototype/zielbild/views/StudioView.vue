<script setup lang="ts">
/** B8. Jede Darstellung stammt aus ihrer echten Quelle im Prototyp. */
import { computed, ref } from 'vue'
import { flows } from '../flows'
import { viewIds, views } from '../map'
import { downloadEdition, inPreview, portable } from '../edition-file'
import { back, go, here, pullOf, pullName, s } from '../store'
import { attach, beforeWork, preview, openPlan } from '../studio'
import { latest, replay } from '../studio-model'
import NativeField from '../parts/NativeField.vue'
import RowButton from '../parts/RowButton.vue'
import ScreenBody from '../parts/ScreenBody.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import StudioOrder from '../parts/StudioOrder.vue'
import StudioReview from '../parts/StudioReview.vue'
import BottomSheet from '../parts/BottomSheet.vue'

const pull = pullOf(here.value.id)!
const book = computed(() => pull.studio)
const part = computed(() => here.value.panel)
const filter = ref('')
const start = ref('Den Weg vom ersten Gespräch bis zum Pull Request am Handy prüfen.')
const titles = {
  sitemap: 'Sitemap',
  flows: 'User-Flows',
  assets: 'Design-Assets',
  versions: 'Fassungen',
  plan: 'Umsetzung planen',
  actions: 'Studio',
  report: 'Studio'
}
const paths = flows.filter((flow) => flow.id !== 'Studio')
const pages = viewIds.filter((id) => id !== 'B9')
const found = computed(() =>
  pages.filter((id) => (id + ' ' + views[id].name).toLowerCase().includes(filter.value.trim().toLowerCase()))
)
const save = ref(false)
const source = computed(() => book.value && latest(book.value))
const blocked = computed(() => beforeWork(pull))
function home() {
  const at = s.way.findLastIndex((p) => p.view === 'B2' && p.id === pull.id)
  if (at < 0) return go('B2', pull.id)
  s.way = s.way.slice(0, at + 1)
  s.future = []
}
</script>

<template>
  <ScreenTop :title="part ? titles[part] : 'Studio'">{{ pullName(pull) }} · {{ pull.title }}</ScreenTop>
  <ScreenBody :key="part ?? 'studio'" :section="part ?? 'studio'">
    <div v-if="!book" class="grid gap-3 p-4">
      <h2 class="font-semibold text-highlighted">Noch kein Clickdummy</h2>
      <p>Beginne mit allen Seiten und Abläufen der Remote-Control-Vorlage. Das Studio verbindet sie mit diesem PR.</p>
      <NativeField label="Was möchtest du prüfen?" required v-model="start" :rows="3" />
      <p v-if="blocked" class="text-warning" role="status">{{ blocked }}</p>
      <UButton block :disabled="!start.trim() || !!blocked" @click="attach(pull, start)">Clickdummy anlegen</UButton>
      <UButton block variant="ghost" @click="back">Abbrechen</UButton>
    </div>
    <div v-else-if="part === 'sitemap'" class="grid gap-1 p-2">
      <div class="px-3 py-2">
        <NativeField label="Seite finden" placeholder="Kürzel oder Name" v-model="filter" />
      </div>
      <RowButton v-for="id in found" :key="id" :title="id + ' · ' + views[id].name" @click="preview(pull, id)">
        {{ views[id].stand }} · {{ views[id].up ? 'von ' + views[id].up : 'Einstieg'
        }}{{ source?.pages[id] ? ' · bearbeitet' : '' }}
      </RowButton>
      <UEmpty
        v-if="!found.length"
        title="Keine Seite gefunden"
        variant="naked"
        :actions="[{ label: 'Alle Seiten zeigen', onClick: () => (filter = '') }]"
      />
    </div>
    <div v-else-if="part === 'flows'" class="divide-y divide-default px-4 pb-5">
      <details v-for="path in paths" :key="path.id" class="py-1">
        <summary class="cursor-pointer py-3 font-semibold">{{ path.id }} · {{ path.title }}</summary>
        <p class="mb-3 text-muted">{{ path.question }}</p>
        <UButton block icon="i-lucide-play" @click="preview(pull, book.last, undefined, path.id)">Ablauf starten</UButton>
        <ol class="my-3 grid list-decimal gap-2 pl-5">
          <li v-for="step in path.steps" :key="step.title">
            <strong>{{ step.view }} · {{ step.title }}</strong>
            <p class="text-sm text-muted">{{ step.outcome }}</p>
          </li>
        </ol>
      </details>
    </div>
    <div v-else-if="part === 'assets'" class="p-2">
      <p class="p-3 text-muted">Dieselben Bausteine und Regeln wie im Clickdummy.</p>
      <RowButton title="Design-System" icon="i-lucide-blocks" @click="s.catalog = 'system'"
        >Feld, Freigabe und Zeilen ausprobieren</RowButton
      >
      <RowButton title="Styleguide" icon="i-lucide-palette" @click="s.catalog = 'style'"
        >Schrift, Farben und Kontraste prüfen</RowButton
      >
    </div>
    <div v-else-if="part === 'versions'" class="grid gap-1 p-2">
      <template v-for="item of [...book.editions].reverse()" :key="item.number">
        <RowButton
          :title="'Fassung ' + item.number"
          @click="preview(pull, item.feedback?.page ?? item.seen ?? book.last, item.number, replay(item), true)"
        >
          {{
            item.decision === 'accepted'
              ? 'Abgenommen'
              : item.decision === 'revise'
                ? 'Änderung gewünscht'
                : item === source
                  ? 'Zur Prüfung'
                  : 'Älterer Entwurf'
          }}
          <span v-if="item.feedback" class="basis-full"
            >{{ item.feedback.page
            }}{{ item.feedback.justStep ? ' · ' + item.feedback.flow + ' · Schritt ' + item.feedback.step : '' }} ·
            {{ item.feedback.proposal }}</span
          >
          <span v-if="item.comment" class="basis-full">{{ item.comment }}</span>
          <span v-if="item.review?.trim()" class="basis-full">Offene Prüfnotiz · {{ item.review }}</span>
        </RowButton>
        <UButton
          v-if="
            item.decision === 'accepted' &&
            pull.phase !== 'done' &&
            !s.tickets.some((t) => t.source?.version === item.number && t.source.pull === pull.id)
          "
          block
          variant="soft"
          @click="openPlan(pull, item.number)"
          >Umsetzung für Fassung {{ item.number }} planen</UButton
        >
      </template>
      <UButton v-if="portable && !inPreview" class="m-2" block variant="soft" icon="i-lucide-download" @click="save = true"
        >Als HTML sichern</UButton
      >
      <p v-else-if="inPreview" class="p-3 text-sm text-muted">Sichern kannst du in den Fassungen am äußeren PR.</p>
      <p v-else class="p-3 text-sm text-muted">Zum Sichern die gebaute Einzeldatei öffnen.</p>
    </div>
    <div v-else-if="part === 'plan' && book.accepted" class="p-4"><StudioOrder :pull="pull" /></div>
    <div v-else class="grid gap-5 p-4">
      <StudioReview :pull="pull" />
      <section class="min-w-0">
        <h2 class="font-semibold text-highlighted">Zum Entwurf</h2>
        <div class="-mx-3 divide-y divide-default">
          <RowButton title="Sitemap" icon="i-lucide-list-tree" @click="go('B8', pull.id, 'sitemap')"
            >{{ pages.length }} Seiten im Clickdummy</RowButton
          >
          <RowButton title="User-Flows" icon="i-lucide-route" @click="go('B8', pull.id, 'flows')"
            >Erststart und {{ paths.length - 1 }} Abläufe</RowButton
          >
          <RowButton title="Design-Assets" icon="i-lucide-palette" @click="go('B8', pull.id, 'assets')"
            >Design-System und Styleguide</RowButton
          >
          <RowButton title="Fassungen" icon="i-lucide-history" @click="go('B8', pull.id, 'versions')"
            >Vergleichen und sichern</RowButton
          >
        </div>
      </section>
      <UButton block color="neutral" variant="outline" icon="i-lucide-git-pull-request" @click="home"
        >Zum PR {{ pullName(pull) }}</UButton
      >
    </div>
  </ScreenBody>
  <BottomSheet v-if="source && book" v-model:open="save" :title="'Fassung ' + source.number + ' sichern?'">
    <p>Die HTML-Datei enthält die Vorlage und deine sichtbaren Texte. Rückmeldungen, Gespräche und Bewertungen bleiben im Tab.</p>
    <p class="mt-2 mb-4 text-sm text-muted">Eine Kopie der Vorschau. Die Abnahme und der Verlauf werden nicht übertragen.</p>
    <UButton
      block
      @click="
        downloadEdition(source, book.last);
        save = false
      "
      >HTML herunterladen</UButton
    >
    <UButton block variant="ghost" @click="save = false">Abbrechen</UButton>
  </BottomSheet>
</template>
