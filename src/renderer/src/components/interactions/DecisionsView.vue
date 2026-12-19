<script setup lang="ts">
/**
 * Die Seite „Entscheidungen“ im Hauptbereich (agent-driven-interactions/04, 07): links die Liste mit Suche,
 * Filtern und dem Zugang zu den Komponenten, daneben der App-Rahmen der gewählten Frage oder die Testseite
 * „Komponenten“. Gewählte Frage, Filter und Entwurf stehen im Store und überdauern den Wechsel zwischen Liste,
 * Testseite und anderen Ansichten. Auf schmalen Flächen steht die Liste über der Frage.
 */
import { computed, watch } from 'vue'
import { appShortcut as shortcut } from '../../app/shortcut'
import { useMessages } from '../../composables/use-i18n'
import { byUrgency } from '../../interactions/frame-words'
import { useInteractionsStore } from '../../stores/interactions'
import AppIcon from '../ui/AppIcon.vue'
import DecisionsComponents from './DecisionsComponents.vue'
import DecisionsList from './DecisionsList.vue'
import InteractionFrame from './InteractionFrame.vue'

/** `hidden`: Die Seite steht unter einem Vollbild; die native Ansicht des Gastes muss dann weg. */
const props = defineProps<{ hidden?: boolean }>()
defineEmits<{ back: [] }>()

const t = useMessages()
const store = useInteractionsStore()

/**
 * Die gezeigte Frage: die gewählte, sonst die dringendste. Sie bleibt gezeigt, auch wenn sie nach dem Senden in
 * der Reihenfolge nach hinten rückt.
 */
const current = computed(
  () => store.items.find((item) => item.interactionId === store.chosen) ?? [...store.items].sort(byUrgency)[0]
)
// Die gezeigte Frage gilt als gewählt; so bleibt sie, auch wenn sie in der Reihenfolge nach hinten rückt.
watch(current, (item) => item && (store.chosen = item.interactionId), { immediate: true })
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
      <DecisionsList class="list" :current="store.components ? undefined : current?.interactionId" />
      <div class="detail">
        <DecisionsComponents v-if="store.components" />
        <InteractionFrame
          v-else-if="current"
          :key="current.interactionId"
          :item="current"
          :hidden="props.hidden"
          @later="$emit('back')"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.decisions {
  container-type: inline-size;
}

/* Die Zeile füllt die Höhe der Seite: Der Rahmen gibt sie an die Fläche des Gastes weiter, die Liste rollt selbst. */
.decisions > .body {
  display: grid;
  grid-template-columns: minmax(200px, 260px) minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  gap: 16px;
}

.list,
.detail {
  min-width: 0;
  min-height: 0;
}

.detail {
  display: flex;
  flex-direction: column;
}

/* Schmal: die Liste über der Frage, begrenzt, damit der Rahmen sichtbar bleibt. */
@container (max-width: 640px) {
  .decisions > .body {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr);
  }

  .list {
    max-height: 40vh;
  }
}
</style>
