<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { inboxTrust, type InboxAccessDecision } from '../../../../shared/agent-inbox/access'
import InboxRoleReview from './InboxRoleReview.vue'
import InboxTeamDialog from './InboxTeamDialog.vue'
import InboxGrantRow from './InboxGrantRow.vue'
import { useMessages } from '../../composables/use-i18n'
import { useInboxAccess } from '../../stores/inbox-access'
defineProps<{ connectionsOnly?: boolean }>()
const messages = useMessages()
const text = computed(() => messages.value.inboxAccess)
const access = useInboxAccess()
const { snapshot, busy, failed } = storeToRefs(access)
const matrix = ref(false)
const confirm = ref<string>()
async function load(command?: InboxAccessDecision) {
  confirm.value = undefined
  await access.load(command)
}
function changeTrust(event: Event) {
  const field = event.target
  if (!(field instanceof HTMLSelectElement)) return
  const trust = inboxTrust.find((key) => key === field.value)
  if (trust) void load({ kind: 'trust', trust })
}

onMounted(() => load())
</script>

<template>
  <section class="inbox-access" :aria-busy="busy">
    <label v-if="snapshot && !connectionsOnly" class="trust control-row">
      {{ text.trust }}
      <select class="inbox-select" :value="snapshot.trust" :disabled="busy" @change="changeTrust">
        <option v-for="key in inboxTrust" :value="key" :key="key">{{ text.options[key] }}</option>
      </select>
    </label>
    <button v-if="!connectionsOnly" class="button" type="button" @click="matrix = true">
      {{ messages.inboxProfile.matrix }}
    </button>
    <InboxTeamDialog v-if="matrix" mode="matrix" @close="matrix = false" />
    <InboxRoleReview v-if="!connectionsOnly" />
    <header class="control-row">
      <h3>{{ text.heading }}</h3>
      <button class="button" type="button" :disabled="busy" @click="load()">{{ text.reload }}</button>
    </header>
    <p v-if="failed" role="alert">{{ text.failed }}</p>
    <p v-else-if="snapshot && !snapshot.grants.length">{{ text.empty }}</p>
    <InboxGrantRow
      v-for="grant in snapshot?.grants"
      :key="grant.generation"
      :grant="grant"
      :busy="busy"
      v-model:confirm="confirm"
      @decide="load"
    />
  </section>
</template>

<style scoped>
.inbox-access {
  max-width: 690px;
  overflow-wrap: anywhere;
}
header,
.trust {
  justify-content: space-between;
}
.trust {
  margin-bottom: 20px;
}
p {
  font-size: var(--text-m);
  color: var(--muted);
}
</style>
