<script setup lang="ts">
/** Der lebende Teil des Styleguides (A5): Werte aus dem Theme, gemessen und an Beispielen. Die Regeln stehen in `styleguide.md`. */
import { onMounted, ref } from 'vue'
import StateWord from '../parts/StateWord.vue'
import { phaseWords, statusWords } from '../parts/words'

const roles = [
  { name: 'primary', color: 'text-primary', use: 'die eine Hauptaktion, Links, Auswahl' },
  { name: 'warning', color: 'text-warning', use: 'braucht dich, öffentlich, unklar' },
  { name: 'info', color: 'text-info', use: 'läuft gerade' },
  { name: 'success', color: 'text-success', use: 'frei, fertig, erlaubt' },
  { name: 'error', color: 'text-error', use: 'gescheitert, löschen' },
  { name: 'neutral', color: 'text-muted', use: 'alles andere' }
]
const surfaces = [
  { name: 'bg-default', use: 'Seite' },
  { name: 'bg-muted', use: 'Karte, Code' },
  { name: 'bg-elevated', use: 'Kasten, Eingabefeld' },
  { name: 'bg-accented', use: 'eigene Nachricht, aktive Kapsel' }
]
const pairs = [
  { text: 'text-highlighted', ground: 'bg-default', use: 'Titel' },
  { text: 'text-default', ground: 'bg-default', use: 'Text' },
  { text: 'text-default', ground: 'bg-accented', use: 'eigene Nachricht' },
  { text: 'text-muted', ground: 'bg-default', use: 'Nebenzeile' },
  { text: 'text-muted', ground: 'bg-elevated', use: 'Nebenzeile im Kasten' },
  { text: 'text-dimmed', ground: 'bg-elevated', use: 'Hinweis im Feld' },
  { text: 'text-[color:var(--question-text)]', ground: 'bg-[var(--question-bg)]', use: 'offene Frage' },
  { text: 'text-warning', ground: 'bg-default', use: 'braucht dich' },
  { text: 'text-info', ground: 'bg-default', use: 'läuft' },
  { text: 'text-success', ground: 'bg-default', use: 'frei' },
  { text: 'text-error', ground: 'bg-default', use: 'Fehler' },
  { text: 'text-primary', ground: 'bg-default', use: 'Link' },
  { text: 'text-inverted', ground: 'bg-primary', use: 'Hauptaktion' }
]
const ratios = ref<number[]>([])
const outline = ref<HTMLElement>()
const outlineRatio = ref<number>()
const list = ref<HTMLElement>()
const light = (color: string): number => {
  const canvas = document.createElement('canvas').getContext('2d')!
  canvas.fillStyle = color
  canvas.fillRect(0, 0, 1, 1)
  const [r = 0, g = 0, b = 0] = [...canvas.getImageData(0, 0, 1, 1).data].map((value) =>
    value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4
  )
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (foreground: string, background: string) => {
  const values = [light(foreground), light(background)]
  return (Math.max(...values) + 0.05) / (Math.min(...values) + 0.05)
}
const displayRatio = (value: number | undefined) =>
  value === undefined ? '' : (Math.floor(value * 100) / 100).toLocaleString('de')
onMounted(() => {
  if (outline.value) {
    const style = getComputedStyle(outline.value)
    outlineRatio.value = contrast(style.borderTopColor, style.backgroundColor)
  }
  ratios.value = [...(list.value?.querySelectorAll('[data-pair]') ?? [])].map((one) => {
    const style = getComputedStyle(one)
    return contrast(style.color, style.backgroundColor)
  })
})
const sizes = [
  { cls: 'text-2xl font-bold', name: '24 / fett', use: 'Zugang und Bereiche' },
  { cls: 'text-lg font-bold', name: '18 / fett', use: 'Titel der Ansicht, Abschnitt' },
  { cls: 'text-base', name: '16 / normal', use: 'Felder, damit iOS nicht vergrößert' },
  { cls: 'text-[length:var(--phone-text)]', name: '15 / normal', use: 'Text und Knöpfe' },
  { cls: 'text-sm', name: '14 / normal', use: 'Nebenzeile, Hilfe' },
  { cls: 'text-xs', name: '12 / normal', use: 'Karte und kurze Nebenaktionen' }
]
const icons = [
  ['i-lucide-message-circle', 'Chat'],
  ['i-lucide-git-pull-request', 'Pull Request'],
  ['i-lucide-git-branch', 'Zweig, Basis'],
  ['i-lucide-shapes', 'Epic, Feature'],
  ['i-lucide-bot', 'Agent'],
  ['i-lucide-eye', 'Watcher'],
  ['i-lucide-globe', 'öffentlich'],
  ['i-lucide-lock', 'lokal, gesperrt']
]
</script>

<template>
  <article class="mx-auto grid max-w-3xl gap-10 p-5 pb-16">
    <header>
      <h1 class="text-3xl font-bold text-highlighted">Styleguide</h1>
      <p class="mt-2 text-muted">Die Werte kommen aus dem Theme von Nuxt UI, wie der Clickdummy sie zeigt.</p>
    </header>
    <section>
      <h2 class="mb-3 text-xl font-bold text-highlighted">Farbe hat eine Aufgabe</h2>
      <div class="grid gap-2 sm:grid-cols-2">
        <div v-for="role in roles" :key="role.name" class="flex items-center gap-3">
          <span class="w-28 shrink-0 rounded-lg bg-elevated p-2 text-center font-semibold" :class="role.color">{{ role.name }}</span
          ><span>{{ role.use }}</span>
        </div>
      </div>
      <div class="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div v-for="one in surfaces" :key="one.name" class="rounded-lg border border-accented p-3" :class="one.name">
          <b class="block text-sm">{{ one.name }}</b><span class="text-sm text-muted">{{ one.use }}</span>
        </div>
      </div>
    </section>
    <section>
      <h2 class="mb-1 text-xl font-bold text-highlighted">Kontrast</h2>
      <p class="mb-3 text-muted">Hier gemessen. Text braucht mindestens 4,5 : 1.</p>
      <ul ref="list" class="grid gap-2 sm:grid-cols-2">
        <li
          v-for="(pair, index) in pairs"
          :key="`${pair.text}${pair.ground}`"
          data-pair
          class="flex items-center justify-between gap-2 rounded-lg border border-default px-3 py-2"
          :class="[pair.text, pair.ground]"
        >
          <span
            ><b>{{ pair.use }}</b><span class="block text-sm">{{ pair.text.slice(5) }} auf {{ pair.ground.slice(3) }}</span></span
          ><b class="text-lg">{{ displayRatio(ratios[index]) }}</b>
        </li>
      </ul>
      <p
        ref="outline"
        class="mt-2 flex items-center justify-between gap-2 rounded-lg border border-[var(--field-edge)] bg-elevated px-3 py-2"
      >
        <span><b>Feldkante</b><span class="block text-sm text-muted">Umriss mindestens 3 zu 1</span></span>
        <b data-outline class="text-lg">{{ displayRatio(outlineRatio) }}</b>
      </p>
    </section>
    <section>
      <h2 class="mb-3 text-xl font-bold text-highlighted">Schrift</h2>
      <p
        v-for="size in sizes"
        :key="size.name"
        class="flex flex-wrap items-baseline justify-between gap-x-4 border-b border-default py-2"
      >
        <span :class="size.cls">Suche verbessern</span><span class="text-sm text-muted">{{ size.name }}, {{ size.use }}</span>
      </p>
    </section>
    <section>
      <h2 class="mb-1 text-xl font-bold text-highlighted">Ein Stand ist ein Wort</h2>
      <p class="mb-3 text-muted">Dazu ein Zeichen und eine Farbe. Rechts ohne Farbe: Es bleibt lesbar.</p>
      <div class="grid grid-cols-2 gap-4">
        <div class="grid justify-items-start gap-2">
          <StateWord
            v-for="word in [...Object.values(statusWords), phaseWords.autopilot, phaseWords.review]"
            :key="word.label"
            :word="word"
          />
        </div>
        <div class="grid justify-items-start gap-2 grayscale">
          <StateWord
            v-for="word in [...Object.values(statusWords), phaseWords.autopilot, phaseWords.review]"
            :key="word.label"
            :word="word"
          />
        </div>
      </div>
    </section>
    <section>
      <h2 class="mb-1 text-xl font-bold text-highlighted">Am unteren Rand</h2>
      <p class="mb-3">
        n2 trägt nur Zeichen und Zahlen. Die Kapsel markiert dein Ziel. Feld a hat eine feine Linie. Freigabe C ersetzt das Feld mit
        einer Zeile pro Antwort.
      </p>
      <h2 class="mb-1 text-xl font-bold text-highlighted">Ziele für den Finger</h2>
      <p class="mb-3 text-muted">
        Mindestens 44 mal 44 Pixel, gestrichelt gezeigt. Auch alle sechs Felder für den Zugangscode halten dieses Maß ein.
      </p>
      <div class="flex flex-wrap items-center gap-3">
        <span class="outline-2 outline-dashed outline-warning"><UButton>Senden</UButton></span
        ><span class="outline-2 outline-dashed outline-warning"
          ><UButton icon="i-lucide-arrow-left" color="neutral" variant="ghost" square aria-label="Zurück" /></span
        ><span class="outline-2 outline-dashed outline-warning"><USwitch label="Benachrichtigen" /></span>
      </div>
    </section>
    <section>
      <h2 class="mb-3 text-xl font-bold text-highlighted">Zeichen</h2>
      <ul class="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <li v-for="[name, use] in icons" :key="name" class="flex items-center gap-2">
          <UIcon :name="name" class="size-5" />{{ use }}
        </li>
      </ul>
    </section>
    <section>
      <h2 class="mb-3 text-xl font-bold text-highlighted">Abstand</h2>
      <div class="grid gap-2">
        <p v-for="step in [4, 8, 12, 16, 20]" :key="step" class="flex items-center gap-3">
          <span class="h-4 bg-primary" :style="{ width: `${step * 4}px` }" />{{ step }} px,
          {{
            {
              4: 'Zeichen und Wort',
              8: 'Knöpfe nebeneinander',
              12: 'Rand der Aktionszeile',
              16: 'Rand der Seite',
              20: 'zwischen Abschnitten'
            }[step]
          }}
        </p>
      </div>
    </section>
    <section>
      <h2 class="mb-3 text-xl font-bold text-highlighted">Sprache</h2>
      <div class="grid gap-3 sm:grid-cols-2">
        <div class="rounded-lg border border-success p-3">
          <b class="text-success">So</b>
          <p>„Dieses Handy darf nicht antworten. Erlaube am Rechner Freigaben und Terminaleingaben.“</p>
        </div>
        <div class="rounded-lg border border-error p-3">
          <b class="text-error">So nicht</b>
          <p>„Fehler 403: Berechtigung fehlt.“</p>
        </div>
      </div>
    </section>
  </article>
</template>
