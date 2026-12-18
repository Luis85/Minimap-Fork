<script setup lang="ts">
/**
 * Der Clickdummy mcp-server/02: das echte Fenster der App (`App.vue`) mit der echten Seite Einstellungen. Die Gruppe
 * „MCP-Server“ gibt es in `SETTINGS_GROUPS` noch nicht (07); der Rahmen hängt darum einen Abschnitt mit `h2` direkt
 * nach der Gruppe „Erweiterungen“ ein, den Entwurf (`SettingsMcpServer.vue`) per Teleport hinein, und eine Zeile in
 * die Gliederung der Seitenleiste. Was die App schreiben würde, steht im Protokoll des Panels. Der ruhige Hinweis
 * „Port belegt“ geht über den echten Weg der Hinweise des Hauptprozesses (`receiveNotice`) in den Stapel unten rechts.
 */
import { computed, nextTick, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import App from '@src/renderer/src/App.vue'
import { useSidebarActions } from '@src/renderer/src/composables/use-sidebar-actions'
import { receiveNotice } from '@src/renderer/src/frame/window-notices'
import { useEnvironmentStore } from '@src/renderer/src/stores/environment'
import { useClickdummy } from '@clickdummy/kit'
import {
  allAs,
  DEFAULT_PORT,
  servers as serversOf,
  TOKEN,
  type Endpoint,
  type ProjectFile,
  type SharedServer
} from './daten'
import SettingsMcpServer from './SettingsMcpServer.vue'
import { useMcpTexts } from './texte'
import { scenarioOf, sectionOf, type Scenario } from './zustaende'

const GROUP_ID = 'settings-mcp-server'

const { state, isOn, load, record, host } = useClickdummy()
const t = useMcpTexts()
const environments = useEnvironmentStore()
const actions = useSidebarActions()

const scenario = shallowRef<Scenario>(scenarioOf(state.value))
const endpoint = ref<Endpoint>({ kind: 'off' })
const withApp = ref(false)
const port = ref(DEFAULT_PORT)
const token = ref(TOKEN)
const disabled = ref(new Set<SharedServer>())
const disconnected = ref(new Set<SharedServer>())
const project = ref<ProjectFile | undefined>()
const target = shallowRef<HTMLElement | null>(null)
const folder = computed(() => (scenario.value.project ? environments.environment?.name : undefined))

const servers = computed(() =>
  serversOf(endpoint.value.kind === 'running', load, isOn('lange-namen')).map((server) => {
    const id = server.id === 'studio' ? undefined : server.id
    if (id && disabled.value.has(id)) return { ...server, enabled: false, clients: [] }
    if (id && disconnected.value.has(id)) return { ...server, clients: [] }
    return server
  })
)

// Die Seite hängt aus, sobald man sie verlässt: Abschnitt und Zeile der Gliederung kommen mit ihr wieder.
const observer = new MutationObserver(() => {
  target.value = mountGroup()
  mountOutlineRow()
})
observer.observe(document.body, { childList: true, subtree: true })
onBeforeUnmount(() => observer.disconnect())

/** Der Abschnitt der Gruppe nach „Erweiterungen“, wie `SettingsPage.vue` ihn für jede Gruppe baut. */
function mountGroup(): HTMLElement | null {
  const existing = document.getElementById(GROUP_ID)
  if (existing) return existing
  const extensions = document.getElementById('settings-extensions')
  if (!extensions) return null
  const section = document.createElement('section')
  section.id = GROUP_ID
  section.className = 'settings-group'
  section.dataset['group'] = 'mcp-server'
  section.setAttribute('aria-labelledby', `${GROUP_ID}-heading`)
  extensions.after(section)
  return section
}

/** Die Zeile der Gliederung nach „Erweiterungen“; ein Klick rollt zur Gruppe. */
function mountOutlineRow(): void {
  if (document.querySelector('[data-clickdummy-outline]')) return
  const rows = [...document.querySelectorAll<HTMLElement>('.side-items > li.side-row')]
  const extensions = rows.find(
    (row) =>
      row.querySelector('.title')?.textContent?.trim() ===
      document.getElementById('settings-extensions-heading')?.textContent?.trim()
  )
  if (!extensions) return
  const row = extensions.cloneNode(true) as HTMLElement
  row.dataset['clickdummyOutline'] = ''
  row.removeAttribute('aria-current')
  row.querySelector('.title')!.textContent = t.value.group
  row.addEventListener('click', () => void showGroup())
  extensions.after(row)
}

/** Wartet, bis das Fenster der Umgebung steht; davor geht kein Sprung. */
async function ready(): Promise<void> {
  for (let tries = 0; tries < 200 && !document.querySelector('.environment'); tries++) {
    await new Promise((resolve) => setTimeout(resolve, 25))
  }
}

/** Rollt die Gruppe (oder ihren Abschnitt „Im Projekt“) nach oben und gibt der Überschrift den Fokus. */
async function showGroup(section?: string): Promise<void> {
  for (let tries = 0; tries < 200 && !document.querySelector(`#${GROUP_ID} .mcp-server`); tries++) {
    await new Promise((resolve) => setTimeout(resolve, 25))
  }
  const group = document.getElementById(GROUP_ID)
  const at = section ? group?.querySelector(`[data-section="${section}"]`) : group
  at?.scrollIntoView({ block: 'start' })
  document.getElementById(`${GROUP_ID}-heading`)?.focus({ preventScroll: true })
}

watch(
  state,
  async (name) => {
    const next = scenarioOf(name)
    scenario.value = next
    endpoint.value = next.endpoint
    port.value = DEFAULT_PORT
    token.value = TOKEN
    disabled.value = new Set(next.disabled)
    disconnected.value = new Set()
    project.value = next.project && {
      name: '.mcp.json',
      exists: !isOn('keine-datei'),
      entries: isOn('keine-datei') ? allAs('missing') : { ...next.project }
    }
    await ready()
    if (next.notice) await actions.leaveSettings()
    else await actions.settings()
    await nextTick()
    if (next.notice) receiveNotice({ message: t.value.portNotice(DEFAULT_PORT), calm: true })
    else await showGroup(sectionOf[name])
  },
  { immediate: true }
)

// Was die App schreiben würde; die Kanäle sind Vorschläge für 03, 06, 07 und 08.
function start(): void {
  record({ channel: 'mcp-endpoint.start', payload: { port: port.value } })
  endpoint.value = { kind: 'starting' }
  const busy = scenario.value.endpoint.kind === 'port-in-use'
  setTimeout(() => {
    endpoint.value = busy ? { kind: 'port-in-use', port: port.value } : { kind: 'running', port: port.value }
  }, 700)
}

function stop(): void {
  record({ channel: 'mcp-endpoint.stop', payload: {} })
  endpoint.value = { kind: 'stopped' }
}

function setWithApp(on: boolean): void {
  withApp.value = on
  record({ channel: 'settings.set', payload: { key: 'mcpEndpoint.startWithApp', value: on } })
}

function setPort(value: number): void {
  port.value = value
  record({ channel: 'settings.set', payload: { key: 'mcpEndpoint.port', value } })
}

function renew(): void {
  record({ channel: 'mcp-endpoint.renew-token', payload: {} })
  token.value = `mm_${Math.random().toString(36).slice(2, 12)}${Math.random().toString(36).slice(2, 12)}`
  disconnected.value = new Set(['extensions', 'inbox'])
}

function toggle(server: SharedServer, on: boolean): void {
  const next = new Set(disabled.value)
  if (on) next.delete(server)
  else next.add(server)
  disabled.value = next
  record({ channel: 'mcp-server.set-enabled', payload: { server, on } })
}

function disconnect(server: SharedServer): void {
  disconnected.value = new Set([...disconnected.value, server])
  record({ channel: 'mcp-server.disconnect', payload: { server } })
}

function write(kind: 'set-up' | 'remove'): void {
  if (!project.value) return
  record({ channel: `mcp-project.${kind}`, payload: { folder: folder.value, file: project.value.name } })
  project.value = { ...project.value, exists: true, entries: allAs(kind === 'set-up' ? 'configured' : 'missing') }
}
</script>

<template>
  <App />
  <Teleport v-if="target" :to="target">
    <h2 :id="`${GROUP_ID}-heading`" tabindex="-1">{{ t.group }}</h2>
    <SettingsMcpServer
      :key="state"
      :endpoint="endpoint"
      :with-app="withApp"
      :port="port"
      :token="token"
      :windows="host === 'win32'"
      :servers="servers"
      :folder="folder"
      :project="project"
      :initially-open="scenario.expanded"
      :asking="scenario.dialog"
      :stdio-open="scenario.stdio ?? false"
      @start="start"
      @stop="stop"
      @update:with-app="setWithApp"
      @update:port="setPort"
      @copy="(line) => record({ channel: 'clipboard.write-text', payload: { line } })"
      @renew="renew"
      @toggle="toggle"
      @disconnect="disconnect"
      @set-up="write('set-up')"
      @remove="write('remove')"
    />
  </Teleport>
</template>
