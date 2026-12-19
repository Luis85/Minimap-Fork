/**
 * Die Werkzeuge der eigenen Schleife für lokale Modelle (ollama-integration/05, ADR 0029): das Register mit
 * geschlossener Menge von Quellen (G8, G13) und Minimaps eigene Werkzeuge (G14). Unabhängig von Ollama; die
 * Schleife (ollama-integration/06) ruft `createToolRegistry(ownTools(…))` je Session mit ihrem Arbeitsordner auf;
 * dazu Minimaps eigene MCP-Werkzeuge (`minimapTools`, ollama-integration/10) und die selbst eingetragener MCP-Server
 * (`foreignServers`, ollama-integration/11).
 */
import type { EnvironmentFiles } from '../ports/environment-files'
import type { TextSearch } from '../ports/text-search'
import { listDirTool, readFileTool, searchTool } from './read-tools'
import type { LocalTool } from './registry'
import { editFileTool, writeFileTool } from './write-tools'

// Nur, was heute jemand nutzt (fallow); die Schleife (ollama-integration/06) nimmt die Typen dazu, die sie braucht.
export { createToolRegistry, defineTool, toolResultText, type ToolResult, type ToolStep } from './registry'
export { minimapTools } from './minimap-tools'
export { foreignServers, type ForeignServers } from './foreign-tools'

/** Die eigenen Werkzeuge in der Folge von G14: erst die lesenden ohne Freigabe, dann die schreibenden mit. */
export function ownTools(ports: { files: EnvironmentFiles; search: TextSearch }): LocalTool[] {
  return [
    readFileTool(ports.files),
    listDirTool(ports.files),
    searchTool(ports.files, ports.search),
    editFileTool(ports.files),
    writeFileTool(ports.files)
  ]
}
