<script setup lang="ts">
/**
 * Die Seite „Entscheidungen“ im Hauptbereich (agent-driven-interactions/04): die
 * Custom-Fragen der Umgebung und der App-Rahmen der gewählten. Die Übersicht
 * mit Filtern und der Einstieg im Gespräch folgen mit Ticket 07 und N47; diese
 * Seite ist der kleinste Ort, an dem eine Frage beantwortet werden kann.
 */
import { computed, onScopeDispose, ref } from 'vue'
import { shownInFrame, type FrameItem } from '../../../../shared/interactions/frame'
import { appShortcut as shortcut } from '../../app/shortcut'
import { useMessages } from '../../composables/use-i18n'
import { useInteractionsStore } from '../../stores/interactions'
import AppIcon from '../ui/AppIcon.vue'
import InteractionFrame from './InteractionFrame.vue'

/** `hidden`: Die Seite steht unter einem Vollbild; die native Ansicht des Gastes muss dann weg. */
const props = defineProps<{ hidden?: boolean }>()
defineEmits<{ back: [] }>()

const t = useMessages()
const store = useInteractionsStore()
onScopeDispose(store.follow())

/** Offene und noch nicht zugestellte Fragen zuerst. */
const items = computed(() => [...store.items].sort((a, b) => Number(shownInFrame(b)) - Number(shownInFrame(a))))
const chosen = ref<string>()
const current = computed(() => items.value.find((item) => item.interactionId === chosen.value) ?? items.value[0])

/** Der Name einer Frage in der Liste: Titel, sonst Fragetext, sonst Kennung. */
const titleOf = (item: FrameItem): string => item.title ?? item.question.text ?? item.interactionId
/** Der Zustand als Wort: nach dem Senden der Stand der Zustellung, sonst der der Frage. */
const stateOf = (item: FrameItem): string =>
  item.sent ? t.value.interactions.delivery[item.sent.delivery] : t.value.interactions.state[item.state]
</script>

<template>
  <div class="page decisions">
    <header>
      <button
        type="button"
        class="button quiet back back-link"
        :title="shortcut.titled(t.sessionDialogs.lists.backToGrid, 'go-backToGrid')"
        @click="$emit('back')"
      >
        <AppIcon name="back" /> {{ t.sessionDialogs.lists.grid }}
      </button>
      <h1 class="page-title" tabindex="-1">{{ t.interactions.heading }}</h1>
    </header>
    <div class="body">
      <p v-if="!items.length" class="notice">{{ t.interactions.empty }}</p>
      <template v-else>
        <nav v-if="items.length > 1" class="questions" :aria-label="t.interactions.list">
          <button
            v-for="item in items"
            :key="item.interactionId"
            type="button"
            class="button quiet question"
            :aria-current="item.interactionId === current?.interactionId ? 'true' : undefined"
            @click="chosen = item.interactionId"
          >
            <span class="question-title">{{ titleOf(item) }}</span>
            <span class="question-state">{{ stateOf(item) }}</span>
          </button>
        </nav>
        <InteractionFrame v-if="current" :key="current.interactionId" :item="current" :hidden="props.hidden" />
      </template>
    </div>
  </div>
</template>

<style scoped>
.decisions > .body {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.questions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.question {
  display: inline-flex;
  gap: 8px;
  max-width: 100%;
}

.question[aria-current='true'] {
  border-color: var(--line-strong);
  background: var(--accent-bg);
}

.question-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.question-state {
  color: var(--muted);
}
</style>
