<script setup lang="ts">
import { computed, onMounted, ref, useTemplateRef } from 'vue'
import { useInterval } from '../../composables/use-dom-event'
import type { RemoteInfo, RemoteSettings } from '../../../../shared/remote'
import { encode } from 'uqr'
import { Smartphone } from '@lucide/vue'
import { useDomEvent } from '../../composables/use-dom-event'
import { useMessages } from '../../composables/use-i18n'
import { useNativeChatStore } from '../../stores/native-chat'
import NativePopover from './NativePopover.vue'

defineProps<{ inert?: boolean }>()
const store = useNativeChatStore()
const messages = useMessages()
const t = computed(() => messages.value.nativeChat.remote)
const button = useTemplateRef('button')
const open = ref(false)
const pending = ref(false)
const share = ref<RemoteInfo>()
const qr = computed(() => {
  const info = share.value
  if (!info?.code) return undefined
  const { data } = encode(info.url + '/#' + info.code, { ecc: 'M', border: 4 })
  return {
    size: data.length,
    path: data.flatMap((row, y) => row.map((black, x) => (black ? 'M' + x + ' ' + y + 'h1v1h-1z' : ''))).join('')
  }
})
const error = ref('')
async function inspect() {
  if (pending.value) return
  const before = share.value
  try {
    const reply = await store.remote({ enabled: true, inspect: true })
    if (before === share.value && !pending.value) share.value = 'url' in reply ? reply : undefined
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
async function change(enabled: boolean, options: Omit<RemoteSettings, 'enabled'> = {}) {
  pending.value = true
  error.value = ''
  try {
    const reply = await store.remote({
      enabled,
      ...options
    })
    if ('reason' in reply) {
      if (reply.reason === 'off') share.value = undefined
      else error.value = t.value[reply.reason]
    } else share.value = reply
  } catch {
    error.value = t.value.unavailable
  } finally {
    pending.value = false
  }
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
    <template v-if="share">
      <template v-if="share.details">
        <p role="status">{{ t.checked }}</p>
        <p :role="share.details.firewall === 'blocked' ? 'alert' : 'status'">
          {{
            share.details.firewall === 'blocked'
              ? t.blocked
              : share.details.firewall === 'unknown'
                ? t.unknown
                : t.clear
          }}
        </p>
        <details>
          <summary>{{ t.fingerprint }}</summary>
          <p>{{ share.details.custom ? t.custom : t.self }}</p>
          <code>{{ share.details.fingerprint }}</code>
        </details>
      </template>
      <template v-if="qr">
        <p>{{ t.instructions }}</p>
        <svg
          :viewBox="'0 0 ' + qr.size + ' ' + qr.size"
          role="img"
          :aria-label="t.connect"
          shape-rendering="crispEdges"
        >
          <rect width="100%" height="100%" fill="white" />
          <path :d="qr.path" fill="black" />
        </svg>
        <details>
          <summary>{{ t.code }}</summary>
          <code>{{ share.code }}</code>
        </details>
      </template>
      <p v-else-if="!share.remembered">{{ t.expired }}</p>
      <code>{{ share.url }}</code>
      <div v-if="share.details">
        <p v-if="share.details.devices.length">{{ t.devices }}</p>
        <div v-for="phone in share.details.devices" :key="phone.id" class="device">
          <div>
            <b>{{ phone.name || t.device }} · {{ phone.id.slice(0, 6) }}</b>
            <button type="button" class="button quiet" :disabled="pending" @click="change(true, { device: phone.id })">
              {{ t.remove }}
            </button>
          </div>
          <small>{{ t.expires }} {{ new Date(phone.until).toLocaleDateString() }}</small>
          <label
            ><input
              type="checkbox"
              :checked="phone.control"
              :disabled="pending"
              @change="change(true, { device: phone.id, control: !phone.control })"
            />{{ t.allow }}</label
          >
        </div>
        <small v-if="share.details.devices.length >= 16">{{ t.limit }}</small>
        <button
          v-else-if="!qr"
          type="button"
          class="button"
          :disabled="pending"
          @click="change(true, { invite: true })"
        >
          {{ t.add }}
        </button>
      </div>
      <details>
        <summary>{{ t.loadingHelp }}</summary>
        <p>{{ t.firewall }}</p>
      </details>
      <button
        v-if="share.remembered"
        type="button"
        class="button quiet"
        :disabled="pending"
        @click="change(false, { forget: true })"
      >
        {{ t.forget }}
      </button>
    </template>
    <p v-else>{{ t.intro }}</p>
    <p v-if="pending && !share" role="status">{{ t.pairing }}</p>
    <p v-if="error" role="alert">{{ error }}</p>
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
.device {
  border-block-start: 1px solid var(--line);
  padding: 10px 0;
}
.device div {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.device label {
  display: block;
  margin-top: 6px;
}
.remote p,
.remote details,
.remote code {
  margin-block: 8px;
}
.remote [role='alert'] {
  font-weight: 600;
}
svg {
  display: block;
  width: min(100%, 240px);
  height: auto;
  margin: 8px auto;
}
code {
  display: block;
  user-select: text;
  overflow-wrap: anywhere;
}
span {
  color: var(--accent);
}
</style>
