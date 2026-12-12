<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { inboxTrust, type InboxGrant, type InboxAccessDecision } from '../../../../shared/agent-inbox/access'
import { currentLocale, useMessages } from '../../composables/use-i18n'
import { useInboxAccess } from '../../stores/inbox-access'
defineProps<{ connectionsOnly?: boolean }>()
const messages = useMessages()
const text = computed(() => messages.value.inboxAccess)
const access = useInboxAccess()
const { snapshot, busy, failed } = storeToRefs(access)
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

function scope(value: InboxGrant['requested']) {
  return [value.provider, value.role, ...value.rights.map((right) => text.value.rights[right]), ...value.targets].join(
    ' · '
  )
}

onMounted(() => load())
</script>

<template>
  <section class="inbox-access" :aria-busy="busy">
    <label v-if="snapshot && !connectionsOnly" class="trust">
      {{ text.trust }}
      <select :value="snapshot.trust" :disabled="busy" @change="changeTrust">
        <option v-for="key in inboxTrust" :value="key" :key="key">{{ text.options[key] }}</option>
      </select>
    </label>
    <header>
      <h3>{{ text.heading }}</h3>
      <button class="button" type="button" :disabled="busy" @click="load()">{{ text.reload }}</button>
    </header>
    <p v-if="failed" role="alert">{{ text.failed }}</p>
    <p v-else-if="snapshot && !snapshot.grants.length">{{ text.empty }}</p>
    <article v-for="grant in snapshot?.grants" :key="grant.generation">
      <header>
        <strong>{{ grant.requested.name }} · {{ grant.requested.actor }}</strong>
        <span :class="{ attention: grant.state === 'pending' }">{{ text.states[grant.state] }}</span>
      </header>
      <p>{{ grant.client }}</p>
      <p v-if="grant.state === 'pending' && grant.previous">{{ text.previous }} · {{ scope(grant.previous) }}</p>
      <p><template v-if="grant.state === 'pending'">{{ text.requested }} · </template>{{ scope(grant.requested) }}</p>
      <p v-if="grant.requested.until">
        {{ text.until }} · {{ new Date(grant.requested.until).toLocaleString(currentLocale()) }}
      </p>
      <div v-if="grant.state === 'pending'" class="choices">
        <button
          class="button quiet"
          data-decision="reject"
          type="button"
          :disabled="busy"
          @click="load({ kind: 'reject', generation: grant.generation })"
        >
          {{ text.reject }}
        </button>
        <button
          class="button"
          data-decision="once"
          type="button"
          :disabled="busy"
          @click="load({ kind: 'once', generation: grant.generation })"
        >
          {{ text.once }}
        </button>
        <button
          v-if="grant.canPersist"
          class="button primary"
          data-decision="always"
          type="button"
          :disabled="busy"
          @click="load({ kind: 'always', generation: grant.generation })"
        >
          {{ text.always }}
        </button>
      </div>
      <div v-if="grant.state === 'approved'" class="choices">
        <template v-if="confirm === grant.generation">
          <button class="button" type="button" :disabled="busy" @click="confirm = undefined">{{ text.cancel }}</button>
          <button
            class="button danger"
            type="button"
            :disabled="busy"
            @click="load({ kind: 'revoke', generation: grant.generation })"
          >
            {{ text.confirm }}
          </button>
        </template>
        <button v-else class="button" type="button" :disabled="busy" @click="confirm = grant.generation">
          {{ text.revoke }}
        </button>
      </div>
    </article>
  </section>
</template>

<style scoped>
.inbox-access {
  max-width: 690px;
  overflow-wrap: anywhere;
}
header,
.trust,
.choices {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}
.trust {
  margin-bottom: 20px;
}
select {
  max-width: 100%;
  padding: 8px;
  color: var(--text);
  background: var(--inset);
  border: 1px solid var(--field-line);
  border-radius: var(--radius-m);
  font: inherit;
}
article {
  border-top: 1px solid var(--line);
  padding: 14px 0;
}
p,
header span {
  font-size: var(--text-m);
  color: var(--muted);
}
.attention {
  color: var(--amber);
}
.choices {
  justify-content: flex-end;
}
</style>
