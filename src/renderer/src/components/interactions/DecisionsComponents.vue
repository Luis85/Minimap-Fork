<script setup lang="ts">
/**
 * „Komponenten“ auf der Seite „Entscheidungen“ (agent-driven-interactions/07, bedienung.md „Übersicht und Rahmen“):
 * die Testseite statt der gewählten Frage. Die Frage bleibt im Store gewählt und ihr Entwurf erhalten; „Zu den
 * Entscheidungen“ führt dorthin zurück. Darunter die Standardvorlagen des Katalogs (Ticket 13) mit Name und Ziel;
 * Favoriten und eigene Vorlagen bringt die Bibliothek (23).
 */
import { computed, onMounted, useTemplateRef } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { templateRows } from '../../interactions/template-rows'
import { useInteractionsStore } from '../../stores/interactions'
import AppIcon from '../ui/AppIcon.vue'

const t = useMessages()
const rows = computed(() => templateRows(t.value.interactions.templates))
const store = useInteractionsStore()
const heading = useTemplateRef<HTMLHeadingElement>('heading')

// Der Wechsel kam per Klick: Die Überschrift der Testseite übernimmt den Fokus vom verschwundenen Knopf.
onMounted(() => heading.value?.focus({ preventScroll: true }))
</script>

<template>
  <section class="components-page" aria-labelledby="decision-components">
    <div class="bar">
      <h2 id="decision-components" ref="heading" tabindex="-1">{{ t.interactions.components }}</h2>
      <button type="button" class="button" data-test="back-to-decisions" @click="store.components = false">
        <AppIcon name="back" /> {{ t.interactions.backToDecisions }}
      </button>
    </div>
    <ul class="templates" :aria-label="t.interactions.templates.list" data-test="templates">
      <li v-for="row in rows" :key="row.id" :data-template="row.id">
        <span class="name">{{ row.name }}</span>
        <span class="goal">{{ row.goal }}</span>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.components-page {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

h2 {
  margin: 0;
}

.templates {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: 0;
  list-style: none;
}

.templates li {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 4px 12px;
  padding: 6px 0;
  border-bottom: 1px solid var(--border);
}

.goal {
  color: var(--text-muted);
}
</style>
