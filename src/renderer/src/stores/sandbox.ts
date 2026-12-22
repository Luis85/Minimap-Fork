import { defineStore } from 'pinia'
import { api } from '../app/api'

/** Sandbox-Projekte (ADR 0045); Anlegen und Öffnen ist eine Anfrage. */
export const useSandboxStore = defineStore('sandbox', () => ({
  create: () => api.sandbox.create(),
  /** Das fragende Fenster bleibt offen. */
  createBeside: () => api.sandbox.createBeside(),
  /** Eine verwaiste behalten oder löschen (sandbox-projekt/06). */
  keepOrphan: (path: string) => api.sandbox.keepOrphan(path),
  removeOrphan: (path: string) => api.sandbox.removeOrphan(path)
}))
