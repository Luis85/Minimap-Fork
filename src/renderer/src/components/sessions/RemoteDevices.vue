<script setup lang="ts">
/**
 * Die gekoppelten Geräte im Dialog von Remote Control: entfernen, Rechte geben und entziehen, auch während es aus ist,
 * was im Bestand steht und nicht gilt, und Erlaubnisse, deren Gerät sie nicht mehr geben dürfte. Gesperrt heißt `aria-disabled`, damit der Fokus bleibt; die Sperre selbst
 * hält `RemoteControl`.
 */
import { computed } from 'vue'
import { remoteText } from '../../../../shared/i18n/remote'
import { currentLanguage, currentLocale } from '../../composables/use-i18n'
import type { RemoteDevice, RemoteSettings, RemoteStock } from '../../../../shared/remote/settings'
import RemoteDeviceActivity from './RemoteDeviceActivity.vue'
const t = computed(() => remoteText(currentLanguage()))
/** `sharing`: Nur dann lässt sich ein weiteres koppeln. */
const props = defineProps<{ stock: RemoteStock; pending: boolean; sharing: boolean; inviting?: boolean }>()
const devices = computed(() => props.stock.devices ?? [])
const notices = computed(() =>
  (props.stock.notices ?? []).map((notice) =>
    'device' in notice ? t.value.notice[notice.kind](notice.device.slice(0, 6)) : t.value.notice[notice.kind]
  )
)
const left = computed(() => props.stock.left ?? [])
const emit = defineEmits<{ change: [options: Omit<RemoteSettings, 'enabled'>] }>()
/** Das Häkchen folgt dem Stand des Rechners, nicht dem Klick: Ein Recht gilt erst, wenn es gespeichert ist. */
function toggle(event: Event, phone: RemoteDevice, right: 'control' | 'start') {
  if (event.target instanceof HTMLInputElement) event.target.checked = phone[right]
  emit('change', { device: phone.id, [right]: !phone[right] })
}
</script>
<template>
  <div>
    <p v-for="(notice, index) in notices" :key="index" role="status">{{ notice }}</p>
    <p v-if="devices.length">{{ t.devices }}</p>
    <div v-for="phone in devices" :key="phone.id" class="device">
      <div>
        <b>{{ phone.name || t.device }} · {{ phone.id.slice(0, 6) }}</b>
        <button
          type="button"
          class="button quiet"
          :aria-disabled="pending || undefined"
          @click="emit('change', { device: phone.id })"
        >
          {{ t.remove }}
        </button>
      </div>
      <small>{{ t.expires }} {{ new Date(phone.until).toLocaleDateString(currentLocale()) }}</small>
      <RemoteDeviceActivity :id="phone.id" :sharing="sharing" />
      <label
        ><input
          type="checkbox"
          :checked="phone.control"
          :aria-disabled="pending || undefined"
          @change="toggle($event, phone, 'control')"
        />{{ t.allow }}</label
      >
      <label
        ><input
          type="checkbox"
          :checked="phone.start"
          :aria-disabled="pending || undefined"
          @change="toggle($event, phone, 'start')"
        />{{ t.allowStart }}</label
      >
    </div>
    <section v-if="left.length" class="left" :aria-label="t.left.title">
      <p>{{ t.left.title }}</p>
      <div v-for="chat in left" :key="chat.session">
        <span><b>{{ chat.title }}</b><small>{{ chat.project }} · {{ chat.device || t.left.removed }}</small></span>
        <button
          type="button"
          class="button quiet"
          :aria-disabled="pending || undefined"
          :aria-label="t.left.takeBackFrom(chat.title)"
          @click="emit('change', { takeBack: chat.session })"
        >
          {{ t.left.takeBack }}
        </button>
      </div>
    </section>
    <small v-if="sharing && devices.length >= 16">{{ t.limit }}</small>
    <button
      v-else-if="sharing && !inviting"
      type="button"
      class="button"
      :aria-disabled="pending || undefined"
      @click="emit('change', { invite: true })"
    >
      {{ devices.length ? t.add : t.addFirst }}
    </button>
  </div>
</template>
<style scoped>
.device {
  border-block-start: 1px solid var(--line);
  padding: 10px 0;
}
.device div {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.left div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.left span {
  min-width: 0;
}
.left :is(b, small) {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.device label {
  display: block;
  margin-top: 6px;
}
</style>
