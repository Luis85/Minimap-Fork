<script setup lang="ts">
/** Der Nutzer kann nur ein eigenes Issue wählen, das noch keinem anderen Entwurf zugeordnet ist. */
import { computed } from 'vue'
import type { FeedbackCandidate } from '../../../../shared/feedback'
import { api } from '../../app/api'
import { useMessages } from '../../composables/use-i18n'

defineProps<{ item: FeedbackCandidate; date: Intl.DateTimeFormat; disabled: boolean }>()
const emit = defineEmits<{ choose: [event: MouseEvent] }>()
const messages = useMessages()
const words = computed(() => messages.value.feedback)
</script>

<template>
  <li>
    <div class="summary">
      <a
        :id="`feedback-issue-${item.number}`"
        :href="item.url"
        @click.prevent="api.app.openExternal({ url: item.url })"
      >
        {{ words.issue }} #{{ item.number }}
      </a>
      <time :datetime="new Date(item.createdAt).toISOString()">{{ date.format(item.createdAt) }}</time>
      <strong v-if="item.exact">{{ words.exact }}</strong>
    </div>
    <p v-if="!item.own">{{ words.foreign }}<span v-if="item.login"> @{{ item.login }}</span></p>
    <p v-if="item.assigned">{{ words.assigned }}</p>
    <button
      v-if="item.own && !item.assigned"
      type="button"
      class="button"
      :aria-describedby="`feedback-issue-${item.number}`"
      :disabled="disabled"
      @click="emit('choose', $event)"
    >
      {{ words.mine }}
    </button>
  </li>
</template>

<style scoped>
li {
  display: grid;
  gap: 8px;
  min-width: 0;
  border-block-start: 1px solid var(--line);
  padding-block: 12px;
}

p {
  margin: 0;
}

.summary {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  align-items: baseline;
}

time {
  color: var(--muted);
}

a {
  justify-self: start;
  color: var(--accent);
}

.button {
  justify-self: start;
  max-width: 100%;
  white-space: normal;
}
</style>
