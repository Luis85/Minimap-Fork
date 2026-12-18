<script setup lang="ts">
/**
 * Der Clickdummy mcp-server/02: das echte Fenster der App (`App.vue`) mit der echten Seite Einstellungen. Seit 07
 * steht die Gruppe „MCP-Server“ mit *Endpunkt* und *Server* in der App (`SettingsMcpServerGroup.vue`); sie liest den
 * Endpunkt über den falschen Transport (endpunkt.ts). Der Rahmen hängt die Entwürfe *Im Projekt* (`McpProject.vue`,
 * Ticket 08) und *Ohne laufende App (stdio)* (Ticket 09) per Teleport an das Ende der echten Gruppe. Was die App
 * schreiben würde, steht im Protokoll des Panels. Der ruhige Hinweis „Port belegt“ geht über den echten Weg der
 * Hinweise des Hauptprozesses (`receiveNotice`) in den Stapel unten rechts.
 */
import { computed, nextTick, onBeforeUnmount, ref, shallowRef, useId, watch } from 'vue'
import App from '@src/renderer/src/App.vue'
import InboxConnections from '@src/renderer/src/components/agent-inbox/InboxConnections.vue'
import { m } from '@src/renderer/src/composables/use-i18n'
import { useSidebarActions } from '@src/renderer/src/composables/use-sidebar-actions'
import { receiveNotice } from '@src/renderer/src/frame/window-notices'
import { settingsGroupId } from '@src/renderer/src/settings/settings-groups'
import { useEnvironmentStore } from '@src/renderer/src/stores/environment'
import { useClickdummy } from '@clickdummy/kit'
import { allAs, DEFAULT_PORT, type ProjectFile } from './daten'
import { clickdummyEndpoint } from './endpunkt'
import McpProject from './McpProject.vue'
import { useMcpTexts } from './texte'
import { scenarioOf, sectionOf, type Scenario } from './zustaende'

const GROUP_ID = settingsGroupId('mcp-server')

const { state, isOn, record } = useClickdummy()
const t = useMcpTexts()
const environments = useEnvironmentStore()
const actions = useSidebarActions()
const endpoint = clickdummyEndpoint()
const headingId = useId()
const stdioId = useId()

const scenario = shallowRef<Scenario>(scenarioOf(state.value))
const project = ref<ProjectFile | undefined>()
const stdio = ref(false)
const target = shallowRef<HTMLElement | null>(null)
const folder = computed(() => (scenario.value.project ? environments.environment?.name : undefined))

// Die Seite hängt aus, sobald man sie verlässt: Die Entwürfe kommen mit der Gruppe wieder.
const observer = new MutationObserver(() => {
  const group = document.getElementById(GROUP_ID)
  if (group !== target.value) target.value = group
})
observer.observe(document.body, { childList: true, subtree: true })
onBeforeUnmount(() => observer.disconnect())

/** Wartet, bis ein Element da ist; davor geht kein Sprung. */
async function until(selector: string): Promise<HTMLElement | null> {
  for (let tries = 0; tries < 200 && !document.querySelector(selector); tries++) {
    await new Promise((resolve) => setTimeout(resolve, 25))
  }
  return document.querySelector<HTMLElement>(selector)
}

/** Rollt die Gruppe (oder einen ihrer Abschnitte) nach oben und gibt der Überschrift den Fokus. */
async function showGroup(section?: string): Promise<void> {
  const group = await until(`#${GROUP_ID} .mcp-server`)
  const at = section ? document.querySelector(`#${GROUP_ID} [data-section="${section}"]`) : group
  at?.scrollIntoView({ block: 'start' })
  document.getElementById(`${GROUP_ID}-heading`)?.focus({ preventScroll: true })
}

/** Klappt den Server des Zustands auf und öffnet die Rückfrage, mit Klicks wie ein Nutzer. */
async function openDetails(next: Scenario): Promise<void> {
  if (next.expanded) (await until(`#${GROUP_ID} [data-server="${next.expanded}"] .actions button`))?.click()
  if (next.dialog === 'renew') (await until(`#${GROUP_ID} [aria-haspopup="dialog"]`))?.click()
}

watch(
  state,
  async (name) => {
    const next = scenarioOf(name)
    scenario.value = next
    endpoint.apply({ endpoint: next.endpoint, disabled: next.disabled ?? [] })
    stdio.value = next.stdio ?? false
    project.value = next.project && {
      name: '.mcp.json',
      exists: !isOn('keine-datei'),
      entries: isOn('keine-datei') ? allAs('missing') : { ...next.project }
    }
    await until('.environment')
    if (next.notice) await actions.leaveSettings()
    else await actions.settings()
    await nextTick()
    if (next.notice) receiveNotice({ message: m().mcpServer.startupPortInUse(DEFAULT_PORT), calm: true })
    else {
      await showGroup(sectionOf[name])
      await openDetails(next)
    }
  },
  { immediate: true }
)

function write(kind: 'set-up' | 'remove'): void {
  if (!project.value) return
  record({ channel: `mcp-project.${kind}`, payload: { folder: folder.value, file: project.value.name } })
  project.value = { ...project.value, exists: true, entries: allAs(kind === 'set-up' ? 'configured' : 'missing') }
}
</script>

<template>
  <App />
  <Teleport v-if="target" :to="target">
    <section :key="state" class="draft" :aria-labelledby="`${headingId}-project`" data-section="project">
      <h3 :id="`${headingId}-project`">{{ t.sections.project }}</h3>
      <McpProject
        :folder="folder"
        :file="project"
        :asking="scenario.dialog === 'setup' || scenario.dialog === 'remove' ? scenario.dialog : undefined"
        @set-up="write('set-up')"
        @remove="write('remove')"
      />
    </section>
    <section class="draft" :aria-labelledby="`${headingId}-stdio`" data-section="stdio">
      <div class="section-head">
        <h3 :id="`${headingId}-stdio`">{{ t.sections.stdio }}</h3>
        <button
          type="button"
          class="button quiet"
          :aria-expanded="stdio"
          :aria-controls="stdioId"
          @click="stdio = !stdio"
        >
          {{ stdio ? t.stdio.hide : t.stdio.show }}
        </button>
      </div>
      <div v-if="stdio" :id="stdioId" class="stdio">
        <InboxConnections />
      </div>
    </section>
  </Teleport>
</template>

<style scoped>
.draft {
  margin-top: 8px;
}

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 34px;
  margin: 20px 0 4px;
}

.section-head h3 {
  margin: 0;
}

/* Die Fläche der Inbox bringt ihre eigene erste Überschrift mit; sie steht hier unter dem Kopf des Abschnitts. */
.stdio :deep(h3:first-of-type) {
  margin-top: 8px;
}
</style>
