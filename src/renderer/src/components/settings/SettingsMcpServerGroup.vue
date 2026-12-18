<script setup lang="ts">
/**
 * Gruppe „MCP-Server“ der Seite Einstellungen, direkt nach „Erweiterungen“ (mcp-server/07): verbindet die Gruppe
 * (`SettingsMcpServer.vue`) mit dem Store `mcp-endpoint` und den Einstellungen `mcpEndpointPort`,
 * `mcpEndpointAutoStart`, `mcpServerExtensions` und `mcpServerInbox`. Nur hier folgt das Fenster dem Endpunkt, und nur
 * solange die Seite zu sehen ist (Q20: kein Zeichen außerhalb der Einstellungen).
 */
import { computed } from 'vue'
import type { McpServerName } from '../../../../shared/mcp/endpoint'
import { api } from '../../app/api'
import { useFollowers } from '../../composables/use-followers'
import { serverRows } from '../../settings/mcp-server-rows'
import { useMcpEndpointStore } from '../../stores/mcp-endpoint'
import { useSettingsStore } from '../../stores/settings'
import SettingsMcpServer from '../mcp-server/SettingsMcpServer.vue'

const endpoint = useMcpEndpointStore()
const settings = useSettingsStore()
useFollowers([endpoint])

const switchKeys = { extensions: 'mcpServerExtensions', inbox: 'mcpServerInbox' } as const

const servers = computed(() =>
  serverRows(endpoint.monitor, {
    extensions: settings.values.mcpServerExtensions,
    inbox: settings.values.mcpServerInbox
  })
)

function toggle(server: McpServerName, on: boolean): void {
  settings.set(switchKeys[server], on)
}
</script>

<template>
  <SettingsMcpServer
    :endpoint="endpoint.state"
    :with-app="settings.values.mcpEndpointAutoStart"
    :port="settings.values.mcpEndpointPort"
    :token="endpoint.token"
    :windows="api.host.id === 'win32'"
    :servers="servers"
    @start="endpoint.start"
    @stop="endpoint.stop"
    @update:with-app="(on) => settings.set('mcpEndpointAutoStart', on)"
    @update:port="(port) => settings.set('mcpEndpointPort', port)"
    @renew="endpoint.renewToken"
    @toggle="toggle"
    @disconnect="endpoint.disconnect"
  />
</template>
