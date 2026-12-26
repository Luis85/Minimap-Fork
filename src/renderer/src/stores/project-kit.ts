/**
 * Das Projekt-Kit im Fenster (geteilte-domaene/11): Zustand und Diff aus dem Hauptprozess, Schreiben und Entfernen. Den
 * Ablauf vom Knopf über den Diff zum Klick hält `use-project-kit.ts`; geschrieben wird nur über `change`.
 */
import { defineStore } from 'pinia'
import { shallowRef } from 'vue'
import type { KitAction } from '../../../shared/project-kit/install'
import { api } from '../app/api'
import { reportError } from '../errors/report-error'

type Status = Awaited<ReturnType<typeof api.projectKit.status>>

const failed = { reason: 'operation-failed' } as const

export const useProjectKitStore = defineStore('project-kit', () => {
  /** Noch nicht gelesen: `undefined`. */
  const status = shallowRef<Status | undefined>()

  /** Kommt eine Anfrage nicht an, steht es im Protokoll, und der Aufrufer bekommt einen Grund. */
  async function asked<T>(operation: string, ask: () => Promise<T>): Promise<T | typeof failed> {
    try {
      return await ask()
    } catch (error) {
      reportError(operation, error)
      return failed
    }
  }

  async function load(): Promise<void> {
    status.value = await asked('Projekt-Kit lesen', () => api.projectKit.status({}))
  }

  const preview = (action: KitAction) => asked('Projekt-Kit vergleichen', () => api.projectKit.preview({ action }))

  /** Ändert die Datei gegen den gezeigten Stand und liest danach den neuen, auch wenn es nicht ging. */
  async function change(action: KitAction, input: { token: string; replace: boolean }) {
    const answer = await asked('Projekt-Kit schreiben', () =>
      action === 'write' ? api.projectKit.write(input) : api.projectKit.remove(input)
    )
    await load()
    return answer
  }

  return { status, load, preview, change }
})
