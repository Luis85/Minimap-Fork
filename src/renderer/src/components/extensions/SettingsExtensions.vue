<script setup lang="ts">
/**
 * Gruppe „Erweiterungen“ der Seite Einstellungen (erweiterungen/06, 07; Teile für 11 bis 13): je Ort ein Abschnitt
 * (Q16), eingebaut mit Schaltern für die optionalen und der Gruppe „Immer an“ für die festen (Q11, `FixedExtensions.vue`),
 * für alle Ordner und aus diesem Ordner je mit Vertrauen und dessen Rücknahme (Q7, 11, 97). Im abgesicherten Start steht oben, dass er gilt, mit
 * dem Weg zurück (Q23). Den Entwicklermodus bringt seit erweiterungen/32 die Kern-Erweiterung „Erweiterungs-Entwicklung“
 * als Abschnitt unter ihrer Zeile (`settingsSections`); `expand` klappt eine Zeile auf und setzt den Fokus in ihren
 * Abschnitt (Befehl „Neue Erweiterung…“). Sind welche fehlgeschlagen,
 * sagt es eine ruhige Summenzeile über der Liste (Abnahme 06); feste zählt ihre Gruppe selbst. `origins` nennt die Orte mit eigenem Abschnitt (seit
 * dem Lader, erweiterungen/10, alle drei). Die Gruppe hält keinen Stand außer, welche Einstellungen aufgeklappt sind; alles andere meldet sie
 * nach oben.
 */
import { computed, nextTick, ref, useId, watch } from 'vue'
import type { ExtensionPlace } from '../../../../shared/extension-api/discover'
import { useMessages } from '../../composables/use-i18n'
import {
  awaitingTrust,
  EXTENSION_ORIGINS,
  failedCount,
  ofOrigin,
  type ExtensionEntry,
  type ExtensionOrigin
} from '../../extensions/extension-view'
import ExtensionRow from './ExtensionRow.vue'
import ExtensionTrustButton from './ExtensionTrustButton.vue'
import FixedExtensions from './FixedExtensions.vue'

const props = defineProps<{
  entries: readonly ExtensionEntry[]
  /** Die Orte mit eigenem Abschnitt; ohne Angabe alle drei. */
  origins?: readonly ExtensionOrigin[]
  safeMode?: boolean
  /** Klappt diese Zeile auf und setzt den Fokus in ihren Abschnitt (erweiterungen/32); jede neue Anfrage einmal. */
  expand?: { readonly id: string } | undefined
  /** Aufgeklappt beim Erscheinen, etwa nach einem Sprung zu den Einstellungen einer Erweiterung. */
  initiallyOpen?: string | undefined
}>()
const emit = defineEmits<{
  toggle: [id: string, on: boolean]
  setting: [id: string, key: string, value: boolean | string | number]
  reload: [id: string]
  reloadWindow: []
  trust: [origin: ExtensionPlace]
  revokeTrust: [origin: ExtensionPlace]
  restart: []
}>()

const messages = useMessages()
const t = computed(() => messages.value.extensions)
const headingId = useId()
const opened = ref(new Set(props.initiallyOpen ? [props.initiallyOpen] : []))

function setOpen(id: string, open: boolean): void {
  const next = new Set(opened.value)
  if (open) next.add(id)
  else next.delete(id)
  opened.value = next
}

const root = ref<HTMLElement>()
/** Wie oft der Fokus auf den Abschnitt wartet: Er lädt beim Aufklappen (`settingsSections`, erweiterungen/29). */
const FOCUS_TRIES = 20

async function focusSection(id: string): Promise<void> {
  for (let tries = 0; tries < FOCUS_TRIES; tries += 1) {
    await nextTick()
    const block = root.value?.querySelector<HTMLElement>(
      `[data-extension="${CSS.escape(id)}"] .extension-settings-block`
    )
    const field = block?.querySelector<HTMLElement>(
      '.extension-section:is(input, button), .extension-section :is(input, button)'
    )
    if (field) return field.focus()
    await new Promise((resolve) => setTimeout(resolve, 25))
  }
}

watch(
  () => props.expand,
  (wanted) => {
    if (!wanted) return
    setOpen(wanted.id, true)
    void focusSection(wanted.id)
  },
  { immediate: true }
)

const failed = computed(() => failedCount(props.entries.filter((entry) => !entry.fixed)))
/** Der Ort für den Knopf im Kopf eines Abschnitts von Nutzern (Ticket 11, 97), im abgesicherten Start keiner. */
const trustOf = (origin: ExtensionOrigin, count: number): ExtensionPlace | undefined =>
  origin === 'core' || props.safeMode || count === 0 ? undefined : origin
const sections = computed(() =>
  (props.origins ?? EXTENSION_ORIGINS).map((origin) => {
    const all = ofOrigin(props.entries, origin)
    const entries = all.filter((entry) => !entry.fixed)
    // Nach der Kennung, auch eine fehlgeschlagene: Sie behält ihren Platz in der Gruppe.
    const fixed = all.filter((entry) => entry.fixed).toSorted((a, b) => a.id.localeCompare(b.id))
    return { origin, entries, fixed, trust: trustOf(origin, entries.length) }
  })
)
</script>

<template>
  <div ref="root" class="extensions" data-setting="extensions">
    <p v-if="safeMode" class="safe-mode" role="status">
      <strong>{{ t.safeMode.title }}</strong>
      <button type="button" class="button" @click="emit('restart')">{{ t.safeMode.restart }}</button>
    </p>
    <p v-if="failed" class="summary" role="status">{{ t.failedCount(failed) }}</p>
    <section
      v-for="{ origin, entries: list, fixed, trust } in sections"
      :key="origin"
      :data-origin="origin"
      :aria-labelledby="`${headingId}-${origin}`"
    >
      <div class="section-head">
        <h3 :id="`${headingId}-${origin}`">{{ t.origins[origin] }}</h3>
        <ExtensionTrustButton
          v-if="trust"
          :origin="trust"
          :untrusted="awaitingTrust(list, trust).length > 0"
          @trust="emit('trust', trust)"
          @revoke-trust="emit('revokeTrust', trust)"
        />
      </div>
      <ul v-if="list.length" class="switch-list">
        <ExtensionRow
          v-for="entry in list"
          :key="entry.id"
          :entry="entry"
          :open="opened.has(entry.id)"
          @update:open="(open) => setOpen(entry.id, open)"
          @toggle="(on) => emit('toggle', entry.id, on)"
          @setting="(key, value) => emit('setting', entry.id, key, value)"
          @reload="emit('reload', entry.id)"
          @reload-window="emit('reloadWindow')"
        />
      </ul>
      <p v-else-if="!fixed.length" class="settings-empty">{{ t.none }}</p>
      <FixedExtensions
        v-if="fixed.length"
        :entries="fixed"
        :opened="opened"
        :expand="expand"
        @update:opened="setOpen"
        @setting="(id, key, value) => emit('setting', id, key, value)"
      />
    </section>
  </div>
</template>

<style scoped>
/* Schmale Seiten stellen Status und Knöpfe unter den Namen (ExtensionRow.vue). */
.extensions {
  container-type: inline-size;
}

.safe-mode {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 14px;
  margin: 0 0 8px;
  padding: 8px 12px;
  background: var(--inset);
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-m);
}

.summary {
  margin: 0 0 4px;
  color: var(--muted);
}

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 34px;
  margin: 16px 0 4px;
}

/* Der Abstand steht am Kopf; `h3` bringt aus settings-page.css eigene Ränder mit. */
.section-head h3 {
  margin: 0;
}
</style>
