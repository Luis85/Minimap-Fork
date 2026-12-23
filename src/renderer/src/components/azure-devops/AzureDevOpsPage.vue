<script setup lang="ts">
/**
 * Die Seite „Azure DevOps“ im Ribbon (azure-devops/02): ohne bestätigte Verbindung das Verbinden, sonst die Verbindung
 * im Kopf mit „Trennen“. Den Stand liest sie beim Öffnen und wenn das Fenster wieder vorn ist, etwa nach einem Pull.
 */
import { computed, nextTick, onMounted, ref, useTemplateRef, watch } from 'vue'
import { BACKLOG_PATH, CONNECTION_PATH } from '../../../../shared/azure-devops/connection'
import { useDomEvent } from '../../composables/use-dom-event'
import { useMessages } from '../../composables/use-i18n'
import { usePageHeading } from '../../composables/use-page-heading'
import { useAzureDevOpsStore } from '../../stores/azure-devops'
import AzureConnect from './AzureConnect.vue'
import AzureQuestion from './AzureQuestion.vue'
import AzureReason from './AzureReason.vue'

const t = useMessages()
const store = useAzureDevOpsStore()
const heading = useTemplateRef('heading')
usePageHeading(heading)

const connected = computed(() => (store.state?.kind === 'connected' ? store.state.connection : undefined))
const asking = ref(false)

onMounted(() => void store.refresh())
useDomEvent('window', 'focus', () => void store.refresh())

function disconnect(): void {
  asking.value = false
  if (connected.value) void store.disconnect(connected.value)
}

// Wechselt der Stand, verschwindet der Knopf, der ihn auslöste. Der Fokus geht dann an die Überschrift statt verloren.
watch(
  () => store.state?.kind,
  async () => {
    await nextTick()
    if (document.activeElement === document.body) heading.value?.focus({ preventScroll: true })
  }
)
</script>

<template>
  <section class="page" :aria-label="t.azureDevOps.title">
    <header>
      <div class="title-row">
        <h1 ref="heading" class="page-title" tabindex="-1">{{ t.azureDevOps.title }}</h1>
        <div v-if="connected" class="actions">
          <button type="button" class="button quiet" @click="asking = true">{{ t.azureDevOps.disconnect }}</button>
        </div>
      </div>
      <p v-if="connected" class="stand">
        <span>{{ connected.organization }} / {{ connected.project }}</span>
      </p>
      <AzureReason v-if="connected && store.reason" :reason="store.reason" />
    </header>
    <div v-if="store.state && !connected" class="body"><AzureConnect /></div>
    <AzureQuestion
      v-if="asking && connected"
      :title="t.azureDevOps.disconnectTitle"
      :action="t.azureDevOps.disconnect"
      @close="asking = false"
      @confirm="disconnect"
    >
      <dl class="facts">
        <dt>{{ t.azureDevOps.removed }}</dt>
        <dd class="mono">{{ CONNECTION_PATH }}</dd>
        <dt>{{ t.azureDevOps.kept }}</dt>
        <dd class="mono">{{ BACKLOG_PATH }}</dd>
      </dl>
    </AzureQuestion>
  </section>
</template>

<style scoped>
.stand {
  display: flex;
  flex-wrap: wrap;
  gap: 2px 6px;
  margin: 0;
  color: var(--muted);
  font-size: var(--text-m);
}
.stand span {
  overflow-wrap: anywhere;
}
</style>
