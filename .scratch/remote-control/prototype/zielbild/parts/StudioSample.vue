<script setup lang="ts">
/** Ein Stand im Prüfchat. Die Beobachtung gehört immer zu genau diesem Entwurf. */
import { computed } from 'vue'
import { assess, demo, firstChat, revision } from '../first-project'
import { go, s } from '../store'
import NativeField from './NativeField.vue'

const stand = computed(() => revision.value!)
const denied = computed(() =>
  s.is.offline
    ? 'Getrennt. Deine Eingaben bleiben hier.'
    : !s.is.canApprove
      ? 'Erlaube am Rechner „Freigaben und Terminaleingaben“.'
      : ''
)
const reading = computed(() => stand.value.reading)
const saved = computed(() => reading.value.saved.includes('fluss'))
const loaded = computed(() => reading.value.visible?.includes('fluss'))
const tested = computed(() => (demo.value ? loaded.value : !!stand.value.note.trim()))
function save() {
  if (!saved.value) reading.value.saved.push('fluss')
}
function reload() {
  reading.value.visible = [...reading.value.saved]
}
</script>

<template>
  <section data-evidence="goal" class="grid min-w-0 gap-2 border-t border-default pt-3" aria-label="Studio">
    <h2 class="flex items-center gap-2 font-semibold text-highlighted">
      <UIcon name="i-lucide-panels-top-left" class="size-5 shrink-0 text-primary" />
      Studio · Stand {{ stand.number }}
    </h2>
    <p class="wrap-anywhere">{{ stand.goal }}</p>
    <template v-if="!stand.result">
      <section v-if="demo" aria-label="Leseliste im Studio" class="grid gap-2 rounded-lg bg-elevated p-3">
        <p class="text-sm text-muted">{{ loaded ? 'Neu geladene Leseliste' : 'Beispiel · Leseliste' }}</p>
        <p class="flex items-center gap-2 font-semibold">
          <UIcon :name="!saved ? 'i-lucide-book-open' : 'i-lucide-bookmark-check'" class="size-5 shrink-0 text-primary" />Wege am
          Fluss
        </p>
        <UButton v-if="!saved" block variant="soft" icon="i-lucide-bookmark" @click="save">Artikel speichern</UButton>
        <UButton v-else-if="!loaded" block variant="soft" icon="i-lucide-refresh-cw" @click="reload">Liste neu laden</UButton>
        <p v-else role="status" class="text-success">Nach dem Neuladen noch da</p>
        <details class="text-sm">
          <summary class="cursor-pointer py-3 font-semibold text-primary">Wie funktioniert das?</summary>
          <p>
            Der Artikel „Wege am Fluss“ hat eine feste Kennung. Beim Speichern merkt sich die Liste diese Kennung. Das Studio liest
            die Liste beim Neuladen erneut aus.
          </p>
          <p class="mt-2 text-muted">
            Gespeichert · {{ reading.saved.length }} von 1<br />Nach dem Laden ·
            {{ reading.visible?.length ?? 'noch nicht geprüft' }}
          </p>
        </details>
      </section>
      <NativeField
        v-model="stand.note"
        :required="!demo"
        :label="demo ? 'Anmerkung' : 'Was hast du beobachtet?'"
        :rows="2"
        :help="
          demo
            ? 'Für einen Änderungswunsch hier den Grund angeben.'
            : 'Eigene Idee. Prüfe deinen Entwurf und beschreibe das Ergebnis.'
        "
      />
      <p v-if="denied" role="alert" class="text-sm text-warning">{{ denied }}</p>
      <UButton block :disabled="!!denied || !tested" @click="assess(true)">Prüfziel bestätigen</UButton>
      <UButton block color="neutral" variant="outline" :disabled="!!denied || !stand.note.trim()" @click="assess(false)"
        >Nachbessern</UButton
      >
    </template>
    <UButton v-else-if="stand.result === 'revise'" block variant="soft" @click="go('C5', firstChat)">Prüfziel überarbeiten</UButton>
    <template v-else>
      <p class="flex items-start gap-2 text-success">
        <UIcon name="i-lucide-check" class="mt-1 size-4 shrink-0" />Von dir bestätigt
      </p>
      <p data-evidence="observation" class="wrap-anywhere">{{ stand.observation }}</p>
      <UButton v-if="s.first?.request && !s.is.noGit && !s.is.noBacklog" block variant="soft" @click="go('B2', s.first.request)"
        >Zum Pull Request</UButton
      >
    </template>
  </section>
</template>
