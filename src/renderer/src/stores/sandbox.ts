import { defineStore } from 'pinia'
import { api } from '../app/api'

/** Sandbox-Projekte (ADR 0048); Anlegen und Öffnen ist eine Anfrage. */
export const useSandboxStore = defineStore('sandbox', () => ({
  create: () => api.sandbox.create(),
  /** Das fragende Fenster bleibt offen. */
  createBeside: () => api.sandbox.createBeside(),
  /** Löscht eine, die offen sein kann (sandbox-projekt/08). */
  remove: (path: string) => api.sandbox.remove(path),
  /** Holt den Grund einmal ab; danach gibt es ihn nicht mehr. */
  takeRefusal: () => api.sandbox.takeRefusal(),
  /** Eine verwaiste behalten oder löschen (sandbox-projekt/06). */
  keepOrphan: (path: string) => api.sandbox.keepOrphan(path),
  removeOrphan: (path: string) => api.sandbox.removeOrphan(path),
  /** Hält den Umzug beim Beenden an (sandbox-projekt/09). */
  stopMoving: () => api.sandbox.stopMoving()
}))
