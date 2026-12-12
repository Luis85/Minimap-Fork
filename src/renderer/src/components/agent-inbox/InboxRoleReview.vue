<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import type { RoleDifference } from '../../../../shared/agent-inbox/role-review'
import { storeToRefs } from 'pinia'
import { useInboxRoles } from '../../stores/inbox-roles'
import { useMessages } from '../../composables/use-i18n'

const messages = useMessages()
const text = computed(() => messages.value.inboxProfile)
const roles = useInboxRoles()
const { pending, busy, failed } = storeToRefs(roles)
const selected = ref<string[]>([])
async function load(item?: RoleDifference) {
  if (item && !selected.value.includes(item.token)) return
  await roles.load(item)
  selected.value = []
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
    <details v-for="item in pending" :key="item.token" :data-role-id="item.after.profile.id">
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
