<script setup lang="ts">
import RemotePanel from './RemotePanel.vue'
import { computed, onMounted, ref, useTemplateRef } from 'vue'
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
const open = ref(false)
const pending = ref(false)
const share = ref<RemoteInfo>()
const error = ref('')
/** Der Entzug, der gilt, aber nicht gespeichert ist: Der Dialog bietet ihn noch einmal an. */
const unsaved = ref<RemoteSettings>()
async function inspect() {
  if (pending.value) return
  const before = share.value
  try {
    const reply = await store.remote({ enabled: true, inspect: true })
    if (before === share.value && !pending.value) share.value = 'url' in reply ? reply : undefined
    // Eine neue Freigabe holt das Entfernen aller Geräte selbst nach; ein erneuter Versuch träfe ihre neuen Geräte.
    if (share.value && unsaved.value?.forget) {
      unsaved.value = undefined
      error.value = ''
    }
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
const isUnsaved = (reply: object): reply is RemoteUnsaved =>
  'reason' in reply && (reply.reason === 'removal-unsaved' || reply.reason === 'right-unsaved')
async function change(enabled: boolean, options: Omit<RemoteSettings, 'enabled'> = {}) {
  const settings = { enabled, ...options }
  pending.value = true
  error.value = ''
  unsaved.value = undefined
  try {
    const reply = await store.remote(settings)
    if (isUnsaved(reply)) {
      error.value = t.value[reply.reason]
      unsaved.value = settings
    } else if ('reason' in reply) {
      if (reply.reason === 'off') share.value = undefined
      else error.value = t.value[reply.reason]
    } else share.value = reply
  } catch {
    error.value = t.value.unavailable
  } finally {
    pending.value = false
  }
  // Der Entzug gilt schon: Der Dialog zeigt den Stand ohne das Gerät oder das Recht.
  if (unsaved.value) await inspect()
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
    :anchor="button"
    :width="360"
    right
    class="remote"
    role="region"
    :aria-label="t.title"
    @dismiss="open = false"
  >
    <b>{{ t.title }}</b>
    <RemotePanel v-if="share" :share="share" :pending="pending" @change="change" />
    <p v-else>{{ t.intro }}</p>
    <p v-if="pending && !share" role="status">{{ t.pairing }}</p>
    <p v-if="error" role="alert">{{ error }}</p>
    <button v-if="unsaved" class="button" type="button" :disabled="pending" @click="change(unsaved.enabled, unsaved)">
      {{ t.retry }}
    </button>
    <button class="button" type="button" :disabled="pending" @click="change(!share)">
      {{ share ? t.stop : t.start }}
    </button>
    <button class="button quiet" type="button" @click="open = false">{{ t.close }}</button>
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
span {
  color: var(--accent);
}
</style>
