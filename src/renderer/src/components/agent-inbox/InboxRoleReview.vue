<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import type { RoleDifference } from '../../../../shared/agent-inbox/role-review'
import { inbox } from '../../../../shared/contract/inbox'
import { api } from '../../app/api'
import { inboxRequest } from '../../agent-inbox/ipc'
import { useMessages } from '../../composables/use-i18n'

const messages = useMessages()
const text = computed(() => messages.value.inboxProfile)
const pending = ref<RoleDifference[]>([])
const selected = ref<string[]>([])
const failed = ref(false)
const busy = ref(false)
async function load(item?: RoleDifference) {
  if (busy.value) return
  if (item && !selected.value.includes(item.token)) return
  busy.value = true
  const command = item ? { decision: { id: item.after.profile.id, token: item.token, includeOpen: true } } : {}
  const refusal = { reason: 'unavailable' } as const
  const result = await inboxRequest(inbox.reviewRoles.input, command, api.inbox.reviewRoles, {
    invalid: refusal,
    failed: refusal
  })
  busy.value = false
  selected.value = []
  failed.value = 'reason' in result
  pending.value = 'value' in result ? result.value : []
}
onMounted(() => load())
</script>
<template>
  <section :aria-busy="busy">
    <header>
      <h3>{{ text.roles }}</h3>
      <button class="button" type="button" :disabled="busy" @click="load()">{{ messages.inboxAccess.reload }}</button>
    </header>
    <p v-if="failed" role="alert">{{ text.reviewFailed }}</p>
    <p v-else-if="!busy && !pending.length">{{ text.reviewed }}</p>
    <details v-for="item in pending" :key="item.token">
      <summary>{{ item.after.profile.name }} · {{ item.after.profile.id }}</summary>
      <template v-for="column in ['before', 'after'] as const" :key="column">
        <article v-if="item[column]">
          <strong>{{ text[column] }}</strong>
          <dl>
            <dt>{{ text.provider }}</dt>
            <dd>{{ item[column].profile.provider === 'mailbox' ? text.mailbox : text.claude }}</dd>
            <dt>{{ text.activation }}</dt>
            <dd>{{ messages.inbox.involvement[item[column].profile.activation] }}</dd>
            <dt>{{ text.capability }}</dt>
            <dd>{{ text.capabilities[item[column].profile.capabilityProfile] }}</dd>
            <dt>{{ text.targets }}</dt>
            <dd>{{ item[column].profile.allowedTargets.join(', ') || text.noTemplate }}</dd>
            <dt>{{ text.model }}</dt>
            <dd>{{ item[column].profile.model }} · {{ item[column].profile.effort }}</dd>
            <dt>{{ text.template }}</dt>
            <dd>{{ item[column].profile.template || text.noTemplate }}</dd>
            <dt>{{ text.prompt }}</dt>
            <dd>{{ item[column].profile.body }} {{ item[column].template }}</dd>
          </dl>
        </article>
      </template>
      <label
        ><input type="checkbox" v-model="selected" :value="item.token" :disabled="busy" />{{ text.includeOpen }}</label
      >
      <button
        class="button primary"
        type="button"
        data-accept-role
        :disabled="busy || !selected.includes(item.token)"
        @click="load(item)"
      >
        {{ text.approveRole }}
      </button>
    </details>
  </section>
</template>
<style scoped>
section {
  margin: 18px 0;
}
header,
label {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 12px 0;
}
header {
  justify-content: space-between;
}
details {
  border-top: 1px solid var(--line);
  padding: 10px 0;
}
summary {
  cursor: pointer;
}
article {
  margin-top: 14px;
}
dl {
  display: grid;
  grid-template-columns: minmax(85px, 30%) 1fr;
  gap: 6px;
  margin: 10px 0;
}
dd {
  white-space: pre-wrap;
  margin: 0;
  max-height: 12rem;
  overflow: auto;
}
dt,
p {
  color: var(--muted);
}
</style>
