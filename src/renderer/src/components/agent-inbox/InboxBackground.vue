<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { inbox } from '../../../../shared/contract/inbox'
import { api } from '../../app/api'
import { inboxRequest } from '../../agent-inbox/ipc'
import { useMessages } from '../../composables/use-i18n'

const messages = useMessages()
const text = computed(() => messages.value.inboxBackground)
const enabled = ref(false)
const busy = ref(false)
const failed = ref(false)
async function update(next?: boolean) {
  if (busy.value) return
  busy.value = true
  const status = await inboxRequest(
    inbox.background.input,
    next === undefined ? {} : { enabled: next },
    api.inbox.background,
    { invalid: 'unavailable', failed: 'unavailable' }
  )
  failed.value = status === 'unavailable'
  enabled.value = status === 'on'
  busy.value = false
}
onMounted(() => update())
</script>
<template>
  <section>
    <h3 class="inbox-settings-heading">{{ text.title }}</h3>
    <label
      >{{ text.enable }}
      <input
        type="checkbox"
        :checked="enabled"
        :disabled="busy"
        aria-describedby="inbox-background-scope"
        @change="update(!enabled)"
      />
    </label>
    <p id="inbox-background-scope">{{ text.scope }}</p>
    <p v-if="failed" role="alert">{{ text.unavailable }}</p>
  </section>
</template>
<style scoped>
label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
input {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  accent-color: var(--accent);
}
p {
  color: var(--muted);
  margin: 6px 0 0;
  font-size: 12px;
  line-height: 1.5;
}
p[role='alert'] {
  color: var(--text);
}
</style>
