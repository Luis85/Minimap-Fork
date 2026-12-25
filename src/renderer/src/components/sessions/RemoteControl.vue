<script setup lang="ts">
import RemotePanel from './RemotePanel.vue'
import { computed, nextTick, onMounted, ref, useTemplateRef } from 'vue'
import { useInterval } from '../../composables/use-dom-event'
import type { RemoteInfo, RemoteSettings, RemoteUnsaved } from '../../../../shared/remote'
import { Smartphone } from '@lucide/vue'
import { useDomEvent } from '../../composables/use-dom-event'
import { remoteText } from '../../../../shared/i18n/remote'
import { currentLanguage } from '../../composables/use-i18n'
import { useNativeChatStore } from '../../stores/native-chat'
import NativePopover from './NativePopover.vue'

defineProps<{ inert?: boolean }>()
const store = useNativeChatStore()
const t = computed(() => remoteText(currentLanguage()))
const button = useTemplateRef('button')
const panel = useTemplateRef('panel')
const open = ref(false)
const pending = ref(false)
const share = ref<RemoteInfo>()
const error = ref('')
/** Der Entzug, der gilt, aber nicht gespeichert ist. Der Hinweis bleibt, bis eine Änderung am Bestand gespeichert ist. */
const unsaved = ref<{ settings: RemoteSettings; reason: RemoteUnsaved['reason'] }>()
/** Für ein einzelnes Gerät nimmt der Rechner nur bei laufender Freigabe etwas an. */
const retryable = computed(() => !!unsaved.value && (!!share.value || !!unsaved.value.settings.forget))
function show(next: RemoteInfo | undefined) {
  share.value = next
  // Eine neue Freigabe holt das Entfernen aller Geräte selbst nach; ein erneuter Versuch träfe ihre neuen Geräte.
  if (next && unsaved.value?.settings.forget) unsaved.value = undefined
}
async function inspect() {
  if (pending.value) return
  const before = share.value
  try {
    const reply = await store.remote({ enabled: true, inspect: true })
    if (before === share.value && !pending.value) show('url' in reply ? reply : undefined)
  } catch {
    if (open.value) error.value = t.value.unavailable
  }
}
onMounted(inspect)
useDomEvent('window', 'focus', inspect)
useInterval(inspect, 2000, () => open.value)
function toggle() {
  open.value = !open.value
  if (open.value) void inspect()
}
function close() {
  open.value = false
  button.value?.focus({ preventScroll: true })
}
const isUnsaved = (reply: object): reply is RemoteUnsaved =>
  'reason' in reply && (reply.reason === 'removal-unsaved' || reply.reason === 'right-unsaved')
async function change(enabled: boolean, options: Omit<RemoteSettings, 'enabled'> = {}) {
  if (pending.value) return
  const settings = { enabled, ...options }
  pending.value = true
  error.value = ''
  let withdrawn = false
  try {
    const reply = await store.remote(settings)
    withdrawn = isUnsaved(reply)
    accept(reply, settings)
  } catch {
    error.value = t.value.unavailable
  } finally {
    pending.value = false
  }
  // Der Entzug gilt schon: Der Dialog zeigt den Stand ohne das Gerät oder das Recht.
  if (withdrawn) await inspect()
  await keepFocus()
}
function accept(reply: Awaited<ReturnType<typeof store.remote>>, settings: RemoteSettings) {
  if (isUnsaved(reply)) {
    unsaved.value = { settings, reason: reply.reason }
  } else if ('url' in reply) {
    // Jede Änderung an einem Gerät speichert den ganzen Bestand, also auch den Entzug von vorher.
    if (settings.device) unsaved.value = undefined
    show(reply)
  } else if (reply.reason === 'off') {
    if (settings.forget) unsaved.value = undefined
    show(undefined)
  } else error.value = t.value[reply.reason]
}
/** Verschwand der fokussierte Knopf mit der Antwort, bekommt der Dialog den Fokus: Esc schließt ihn weiter. */
async function keepFocus() {
  await nextTick()
  const element: unknown = panel.value?.$el
  if (element instanceof HTMLElement && document.activeElement === document.body) element.focus({ preventScroll: true })
}
</script>
<template>
  <button
    ref="button"
    type="button"
    class="button quiet remote-toggle"
    :inert="inert"
    :title="t.title"
    :aria-label="t.title"
    :aria-expanded="open"
    @click="toggle"
  >
    <Smartphone :size="16" aria-hidden="true" /><span v-if="share">{{ t.on }}</span>
  </button>
  <NativePopover
    v-if="open && button"
    ref="panel"
    :anchor="button"
    :width="360"
    right
    class="remote"
    role="region"
    tabindex="-1"
    :aria-label="t.title"
    @dismiss="open = false"
  >
    <b>{{ t.title }}</b>
    <RemotePanel v-if="share" :share="share" :pending="pending" @change="change" />
    <p v-else>{{ t.intro }}</p>
    <p v-if="pending && !share" role="status">{{ t.pairing }}</p>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-if="unsaved" role="alert">{{ t[unsaved.reason] }}</p>
    <div class="choices">
      <button
        v-if="unsaved && retryable"
        class="button"
        type="button"
        :aria-disabled="pending || undefined"
        @click="change(unsaved.settings.enabled, unsaved.settings)"
      >
        {{ t.retry }}
      </button>
      <button class="button" type="button" :aria-disabled="pending || undefined" @click="change(!share)">
        {{ share ? t.stop : t.start }}
      </button>
      <button class="button quiet" type="button" @click="close">{{ t.close }}</button>
    </div>
  </NativePopover>
</template>
<style scoped>
.remote-toggle {
  -webkit-app-region: no-drag;
  flex: none;
  padding: 5px;
}
.remote[popover] {
  -webkit-app-region: no-drag;
  position: fixed;
  inset: 0;
  margin: auto;
  width: min(420px, 94vw);
  max-height: 90vh;
  height: fit-content;
  padding: 16px;
  white-space: normal;
  line-height: 1.5;
}
.remote p,
.remote details,
.remote code {
  margin-block: 8px;
}
.remote [role='alert'] {
  font-weight: 600;
}
.choices {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
span {
  color: var(--accent);
}
</style>
