<script setup lang="ts">
/**
 * Die Seite „Azure DevOps“ im Ribbon: ohne bestätigte Verbindung das Verbinden (azure-devops/02), sonst der Kopf des
 * Backlogs mit „Abrufen“ und „Trennen“ (azure-devops/03) und die Rückfrage eines Abrufs (azure-devops/04). Den Stand
 * liest sie beim Öffnen und wenn das Fenster wieder vorn ist, etwa nach einem Pull.
 */
import { computed, nextTick, onMounted, ref, useTemplateRef, watch } from 'vue'
import { BACKLOG_PATH, CONNECTION_PATH } from '../../../../shared/azure-devops/connection'
import { useDomEvent } from '../../composables/use-dom-event'
import { useFollowers } from '../../composables/use-followers'
import { useMessages } from '../../composables/use-i18n'
import { usePageHeading } from '../../composables/use-page-heading'
import { useAzureBacklogStore } from '../../stores/azure-backlog'
import { useAzureDevOpsStore } from '../../stores/azure-devops'
import AzureConnect from './AzureConnect.vue'
import AzureOverwrite from './AzureOverwrite.vue'
import AzureQuestion from './AzureQuestion.vue'
import AzureReason from './AzureReason.vue'
import AzureStand from './AzureStand.vue'

const t = useMessages()
const store = useAzureDevOpsStore()
const backlog = useAzureBacklogStore()
const heading = useTemplateRef('heading')
usePageHeading(heading)

const connected = computed(() => (store.state?.kind === 'connected' ? store.state.connection : undefined))
const asking = ref(false)

function refresh(): void {
  void store.refresh()
  void backlog.refresh()
}
useFollowers([{ follow: () => backlog.follow() }])
onMounted(refresh)
useDomEvent('window', 'focus', refresh)

async function fetchItems(): Promise<void> {
  await backlog.fetch()
  if (backlog.reason === 'changed') await store.refresh()
}

// Eine andere Verbindung hat andere Dateien und einen anderen letzten Abruf.
watch(
  () => connected.value && `${connected.value.organization}/${connected.value.project}`,
  () => {
    backlog.reset()
    void backlog.refresh()
  }
)

function disconnect(): void {
  asking.value = false
  if (connected.value) void store.disconnect(connected.value)
}

// Wechselt der Stand, verschwindet der Knopf, der ihn auslöste. Der Fokus geht dann an die Überschrift statt verloren.
watch(
  () => [store.state?.kind, !!backlog.running],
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
          <button type="button" class="button quiet" :disabled="!!backlog.running" @click="asking = true">
            {{ t.azureDevOps.disconnect }}
          </button>
          <button v-if="backlog.running" type="button" class="button" @click="backlog.cancel()">
            {{ t.azureDevOps.cancel }}
          </button>
          <button v-else type="button" class="button primary" @click="fetchItems">{{ t.azureDevOps.fetch }}</button>
        </div>
      </div>
      <AzureStand v-if="connected" :connection="connected" />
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
    <AzureOverwrite v-if="backlog.question" :key="backlog.question.id" :question="backlog.question" />
  </section>
</template>
