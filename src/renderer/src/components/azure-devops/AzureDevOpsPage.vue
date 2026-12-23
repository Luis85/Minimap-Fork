<script setup lang="ts">
/**
 * Die Seite „Azure DevOps“ im Ribbon: ohne bestätigte Verbindung das Verbinden (azure-devops/02), sonst der Kopf des
 * Backlogs mit „Abrufen“ und „Trennen“ (azure-devops/03) und die Rückfrage eines Abrufs (azure-devops/04). Die Liste
 * (azure-devops/05) steht auch unter einer unbestätigten Verbindung, denn sie kommt aus den Dateien. Gelesen wird beim
 * Öffnen, wenn sich Dateien ändern und wenn das Fenster wieder vorn ist.
 */
import { computed, nextTick, onMounted, ref, useTemplateRef, watch } from 'vue'
import { BACKLOG_PATH, CONNECTION_PATH } from '../../../../shared/azure-devops/connection'
import { useDomEvent } from '../../composables/use-dom-event'
import { useFollowers } from '../../composables/use-followers'
import { useMessages } from '../../composables/use-i18n'
import { usePageHeading } from '../../composables/use-page-heading'
import { useAzureBacklogStore } from '../../stores/azure-backlog'
import { useAzureBacklogListStore } from '../../stores/azure-backlog-list'
import { useAzureDevOpsStore } from '../../stores/azure-devops'
import AzureBacklog from './AzureBacklog.vue'
import AzureConnect from './AzureConnect.vue'
import AzureOverwrite from './AzureOverwrite.vue'
import AzureQuestion from './AzureQuestion.vue'
import AzureReason from './AzureReason.vue'
import AzureStand from './AzureStand.vue'

const t = useMessages()
const store = useAzureDevOpsStore()
const backlog = useAzureBacklogStore()
const list = useAzureBacklogListStore()
const heading = useTemplateRef('heading')
usePageHeading(heading)

const connected = computed(() => (store.state?.kind === 'connected' ? store.state.connection : undefined))
/** Die Datei nennt eine Verbindung, bestätigt oder nicht: Dann zeigt die Seite, was unter ihr im Projekt liegt. */
const listed = computed(() => !!store.connection && !!list.items?.length)
const asking = ref(false)

function refresh(): void {
  void store.refresh()
  void backlog.refresh()
  void list.refresh()
}
useFollowers([{ follow: () => store.follow() }, { follow: () => backlog.follow() }, { follow: () => list.follow() }])
onMounted(refresh)
useDomEvent('window', 'focus', refresh)

async function fetchItems(): Promise<void> {
  await backlog.fetch()
  if (backlog.reason === 'changed') await store.refresh()
}

watch(
  () => store.connection,
  (connection) => {
    // Beim ersten Lesen steht noch keine fest: Dann bleibt, was die Seite zuletzt zeigte.
    if (store.state) list.show(connection)
  },
  { immediate: true }
)

// Eine andere Verbindung hat andere Dateien und einen anderen letzten Abruf.
watch(
  () => connected.value && `${connected.value.organization}/${connected.value.project}`,
  () => {
    backlog.reset()
    void backlog.refresh()
    void list.refresh()
  }
)

function disconnect(): void {
  asking.value = false
  if (connected.value) void store.disconnect(connected.value)
}

// Wechselt der Stand, verschwindet der Knopf, der ihn auslöste. Der Fokus geht dann an die Überschrift statt verloren.
watch([() => store.state?.kind, () => !!backlog.running], async () => {
  await nextTick()
  if (document.activeElement === document.body) heading.value?.focus({ preventScroll: true })
})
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
    <div v-if="store.state && !connected" class="body">
      <AzureConnect />
      <AzureBacklog v-if="listed" class="shared" />
    </div>
    <div v-else-if="listed" class="body"><AzureBacklog /></div>
    <div v-else-if="connected && list.items && backlog.state?.fetched && !backlog.running" class="body">
      <p class="notice" role="status">{{ t.azureDevOps.none }}</p>
    </div>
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

<style scoped>
.shared {
  margin-top: 24px;
}
</style>
