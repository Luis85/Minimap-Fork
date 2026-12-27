<script setup lang="ts">
/** R0. Der Prototyp zeigt die Einrichtung am Rechner. Der erste Chat gehört dann zum Projekt auf beiden Geräten. */
import { logo } from '../brand'
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import { finishSetup, startBlock } from '../first-project'
import { s } from '../store'
import ScreenBody from '../parts/ScreenBody.vue'
import NativeField from '../parts/NativeField.vue'

defineEmits<{ examples: [] }>()
const path = [
  { icon: 'i-lucide-folder', title: 'Projekt einrichten', detail: 'Du wählst den Ordner und prüfst, was Minimap darin anlegt.' },
  {
    icon: 'i-lucide-message-circle',
    title: 'Eine Idee im Chat klären',
    detail: 'Gemeinsam mit dem Agenten legst du fest, woran du den Erfolg erkennst.'
  },
  {
    icon: 'i-lucide-git-pull-request',
    title: 'Die Umsetzung verfolgen',
    detail: 'Vom ersten Versuch im Studio bis zum Pull Request bleibt das Gespräch verknüpft.'
  }
]
const setup = computed(() => s.first!)
const step = computed(() => (setup.value.stage === 'install' ? 1 : setup.value.stage === 'folder' ? 2 : 3))
const title = useTemplateRef<HTMLElement>('title')
const problem = ref('')
const error = computed(
  () =>
    startBlock.value ||
    (s.is.refuseOpen ? 'Der Ordner lässt sich nicht öffnen. Prüfe am Rechner den Zugriff und versuche es erneut.' : '')
)
function preview() {
  const name = setup.value.name.trim()
  if (!name || name === '.' || name === '..' || /[\\/]/.test(name) || name.length > 64) {
    problem.value = 'Gib einen Ordnernamen mit bis zu 64 Zeichen ein, ohne Pfad.'
    title.value?.parentElement?.querySelector('input')?.focus()
    return
  }
  setup.value.name = name
  setup.value.stage = 'preview'
}
watch(step, async () => {
  problem.value = ''
  await nextTick()
  title.value?.focus({ preventScroll: true })
  title.value?.scrollIntoView({ block: 'nearest' })
})
</script>

<template>
  <ScreenBody :key="step">
    <div class="flex min-h-full flex-col gap-4 p-5">
      <div class="flex items-center justify-between gap-2 text-sm text-muted">
        <span class="flex items-center gap-2"><UIcon name="i-lucide-monitor" class="size-4 shrink-0" />Am Rechner · Beispiel</span>
        <span class="shrink-0">{{ step }} von 3</span>
      </div>
      <div class="grid gap-3">
        <img v-if="step === 1" class="size-12" :src="logo" alt="" />
        <h1 ref="title" tabindex="-1" class="text-2xl font-bold leading-tight tracking-tight text-highlighted">
          {{ step === 1 ? 'Minimap installieren' : step === 2 ? 'Dein erstes Projekt' : 'Einrichtung prüfen' }}
        </h1>
        <template v-if="step === 1">
          <p>Aus dem ersten Gespräch wächst deine Projektkarte. Sie zeigt dir, was aus deiner Idee wird.</p>
          <ol class="setup-path my-1 grid gap-3">
            <li v-for="node in path" :key="node.icon" class="relative flex items-start gap-3">
              <UIcon :name="node.icon" class="mt-0.5 size-5 shrink-0 text-primary" />
              <div>
                <span class="font-semibold">{{ node.title }}</span>
                <p class="setup-detail text-sm text-muted">{{ node.detail }}</p>
              </div>
            </li>
          </ol>
          <p class="text-sm text-muted">Du probierst den Ablauf aus. Auf deinem Gerät wird nichts installiert.</p>
        </template>
        <template v-else-if="step === 2">
          <p>Minimap legt den Projektordner am Rechner an. Du kannst einen eigenen Namen wählen oder das Beispiel nutzen.</p>
          <form id="new-project" novalidate @submit.prevent="preview">
            <NativeField
              label="Projektname"
              required
              v-model="setup.name"
              :error="problem"
              placeholder="z. B. Leseliste"
              @input="problem = ''"
            />
            <UButton
              type="button"
              class="mt-1"
              variant="ghost"
              icon="i-lucide-folder"
              @click="
                setup.name = 'Leseliste';
                problem = ''
              "
              >Beispiel „Leseliste“</UButton
            >
          </form>
          <p class="text-sm text-muted">Vor dem Einrichten siehst du, welche Dateien entstehen.</p>
        </template>
        <template v-else>
          <p class="flex min-w-0 items-center gap-2 font-semibold text-primary">
            <UIcon name="i-lucide-folder" class="size-5 shrink-0" /><span class="min-w-0 wrap-anywhere">{{ setup.name }}</span>
          </p>
          <p>Minimap bereitet Regeln, Wörterbuch und Ticketordner vor. Für das Beispiel ist der Agent „Minimap“ freigegeben.</p>
          <details class="text-sm">
            <summary class="cursor-pointer py-3 font-semibold text-primary">Dateien ansehen</summary>
            <p class="text-muted">
              AGENTS.md, CLAUDE.md, GLOSSARY.md, .scratch/ und .minimap/setup.json. Der Beispielordner ist leer.
            </p>
          </details>
          <p>Der erste Chat öffnet sich im Projekt. Das Beispiel zeigt ihn auf einem bereits gekoppelten Handy.</p>
          <p v-if="error" role="alert" class="text-warning">{{ error }}</p>
        </template>
      </div>
      <div class="mt-auto grid gap-1">
        <template v-if="step === 1">
          <UButton block trailing-icon="i-lucide-arrow-right" @click="setup.stage = 'folder'">Installation durchspielen</UButton>
          <UButton block variant="ghost" color="neutral" @click="$emit('examples')">Beispielprojekte öffnen</UButton>
        </template>
        <template v-else>
          <UButton v-if="step === 2" block type="submit" form="new-project">Einrichtung prüfen</UButton>
          <UButton v-else block :disabled="!!error" @click="finishSetup">Einrichten und Chat öffnen</UButton>
          <UButton block color="neutral" variant="ghost" @click="setup.stage = step === 2 ? 'install' : 'folder'">Zurück</UButton>
        </template>
      </div>
    </div>
  </ScreenBody>
</template>

<style scoped>
.setup-path li:not(:last-child)::after {
  content: '';
  position: absolute;
  top: 26px;
  bottom: -10px;
  left: 9px;
  border-left: 1px solid var(--ui-border-accented);
}
@media (height < 44rem) {
  .setup-detail {
    display: none;
  }
}
@media (height >= 44rem) {
  .setup-path {
    margin-block: 1rem;
    gap: 1.5rem;
  }
  .setup-path li:not(:last-child)::after {
    bottom: -20px;
  }
  .setup-detail {
    margin-top: 0.25rem;
  }
}
</style>
