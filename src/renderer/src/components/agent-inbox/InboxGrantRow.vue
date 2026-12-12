<script setup lang="ts">
import { computed } from 'vue'
import type { InboxGrant, InboxAccessDecision } from '../../../../shared/agent-inbox/access'
import { currentLocale, useMessages } from '../../composables/use-i18n'

defineProps<{ grant: InboxGrant; busy: boolean }>()
const confirm = defineModel<string | undefined>('confirm')
const emit = defineEmits<{ decide: [command: InboxAccessDecision] }>()
const messages = useMessages()
const text = computed(() => messages.value.inboxAccess)
function scope(value: InboxGrant['requested']) {
  return [value.provider, value.role, ...value.rights.map((right) => text.value.rights[right]), ...value.targets].join(
    ' · '
  )
}
</script>
<template>
  <article>
    <header class="control-row">
      <strong>{{ grant.requested.name }} · {{ grant.requested.actor }}</strong>
      <span :class="{ attention: grant.state === 'pending' }">{{ text.states[grant.state] }}</span>
    </header>
    <p>{{ grant.client }}</p>
    <p v-if="grant.state === 'pending' && grant.previous">{{ text.previous }} · {{ scope(grant.previous) }}</p>
    <p><template v-if="grant.state === 'pending'">{{ text.requested }} · </template>{{ scope(grant.requested) }}</p>
    <p v-if="grant.requested.until">
      {{ text.until }} · {{ new Date(grant.requested.until).toLocaleString(currentLocale()) }}
    </p>
    <div v-if="grant.state === 'pending'" class="choices control-row">
      <button
        class="button quiet"
        data-decision="reject"
        type="button"
        :disabled="busy"
        @click="emit('decide', { kind: 'reject', generation: grant.generation })"
      >
        {{ text.reject }}
      </button>
      <button
        class="button"
        data-decision="once"
        type="button"
        :disabled="busy"
        @click="emit('decide', { kind: 'once', generation: grant.generation })"
      >
        {{ text.once }}
      </button>
      <button
        v-if="grant.canPersist"
        class="button primary"
        data-decision="always"
        type="button"
        :disabled="busy"
        @click="emit('decide', { kind: 'always', generation: grant.generation })"
      >
        {{ text.always }}
      </button>
    </div>
    <div v-if="grant.state === 'approved'" class="choices control-row">
      <template v-if="confirm === grant.generation">
        <button class="button" type="button" :disabled="busy" @click="confirm = undefined">{{ text.cancel }}</button>
        <button
          class="button danger"
          type="button"
          :disabled="busy"
          @click="emit('decide', { kind: 'revoke', generation: grant.generation })"
        >
          {{ text.confirm }}
        </button>
      </template>
      <button v-else class="button" type="button" :disabled="busy" @click="confirm = grant.generation">
        {{ text.revoke }}
      </button>
    </div>
  </article>
</template>
<style scoped>
header {
  justify-content: space-between;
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
