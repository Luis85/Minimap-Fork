<script setup lang="ts">
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { feedbackDate } from '../../frame/feedback'
import { useFeedbackStore } from '../../stores/feedback'
import AppIcon from '../ui/AppIcon.vue'

const emit = defineEmits<{ select: [id?: string] }>()
const feedback = useFeedbackStore()
const t = useMessages()
const disabled = computed(() => feedback.blocked || !!feedback.preview || feedback.saving)
const sending = computed(() => (feedback.activity === 'publishing' ? feedback.draft?.id : undefined))
</script>

<template>
  <aside :aria-label="t.feedback.drafts">
    <div class="top" :class="{ previewing: feedback.preview }">
      <button type="button" class="button" :disabled="disabled || feedback.dirty" @click="emit('select')">
        <AppIcon name="plus" />{{ t.feedback.create }}
      </button>
      <button
        type="button"
        class="icon-button square"
        :disabled="disabled"
        :aria-label="t.feedback.refresh"
        :title="t.feedback.refresh"
        @click="feedback.reload()"
      >
        <AppIcon name="reload" />
      </button>
    </div>
    <ul v-if="feedback.rows.length">
      <li v-for="row in feedback.rows" :key="row.id">
        <button
          type="button"
          class="entry"
          :aria-current="row.id === feedback.draft?.id ? 'true' : undefined"
          :disabled="disabled || feedback.dirty"
          @click="emit('select', row.id)"
        >
          <span>{{ row.title.trim() || t.feedback.untitled }}</span>
          <small>{{ row.sending || row.id === sending ? t.feedback.sending : t.feedback[row.state] }}</small>
          <small>{{ feedbackDate(row.updatedAt) }}</small>
        </button>
      </li>
    </ul>
    <p v-else class="hint">{{ t.feedback.local }}</p>
  </aside>
</template>

<style scoped>
aside {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 0;
  overflow: auto;
  padding: 12px;
  border-inline-end: 1px solid var(--line);
}

.top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
}

ul {
  list-style: none;
  padding: 0;
  margin: 0;
  overflow: auto;
  min-height: 0;
}

.entry {
  display: grid;
  width: 100%;
  gap: 3px;
  padding: 9px;
  border: 0;
  border-radius: var(--radius-m);
  text-align: start;
  background: transparent;
  cursor: pointer;
}

.entry span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.entry:hover:enabled {
  background: var(--hover);
}

.entry[aria-current] {
  background: var(--accent-bg);
}

.entry:disabled {
  cursor: default;
}

@media (max-width: 580px), (max-height: 380px) {
  aside {
    padding: 8px 12px;
    gap: 6px;
    border-inline-end: 0;
    border-bottom: 1px solid var(--line);
  }

  ul {
    display: flex;
  }

  .entry {
    width: 175px;
  }
}

@media (max-height: 380px) {
  /* Neu und Aktualisieren sind in der Vorschau gesperrt. Die Liste zeigt weiter den Versandstand. */
  .top.previewing {
    display: none;
  }

  aside {
    gap: 4px;
    padding-block: 4px;
  }

  .entry {
    grid-template-columns: max-content minmax(0, 1fr);
    column-gap: 8px;
    width: min(216px, 75vw);
    padding-block: 4px;
  }

  .entry span {
    grid-column: 1 / -1;
  }
}
</style>
