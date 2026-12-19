<script setup lang="ts">
/**
 * „Komponenten“ auf der Seite „Entscheidungen“ (agent-driven-interactions/07, bedienung.md „Übersicht und Rahmen“):
 * die Testseite statt der gewählten Frage. Die Frage bleibt im Store gewählt und ihr Entwurf erhalten; „Zu den
 * Entscheidungen“ führt dorthin zurück. Die Vorlagen selbst bringen der Katalog (Ticket 13) und die Bibliothek (23).
 */
import { onMounted, useTemplateRef } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useInteractionsStore } from '../../stores/interactions'
import AppIcon from '../ui/AppIcon.vue'

const t = useMessages()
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
    <p class="notice">{{ t.interactions.componentsEmpty }}</p>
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
</style>
