import { defineStore } from 'pinia'
import { shallowRef } from 'vue'
import type { Language } from '../../../shared/i18n'
import type { SkillStatus, SkillTarget, SkillWriteResult } from '../../../shared/workflows/skill'
import { api } from '../app/api'
import type { Entry } from '../workflows/library'
import { connectedTargets, skillEntries, skillRow, type SkillRow } from '../workflows/skill-dialog'

interface SkillRequest {
  id: string
  version: string
  language: Language
}
type TargetToken = { target: SkillTarget; token: string }

/** Eine Anfrage, die nicht ankommt oder scheitert, zählt wie keine Antwort; der Dialog sagt es als Wort. */
async function settle<T>(run: () => Promise<T>): Promise<T | undefined> {
  try {
    return (await run()) ?? undefined
  } catch {
    return undefined
  }
}

/**
 * Workflows als Skill (workflows/32, ADR 0035): der Zustand je Workflow für die Zeilen der Bibliothek, gelesen in
 * der Sprache der App für die neueste veröffentlichte Fassung (ein Skill in der anderen Sprache meldet der
 * Hauptprozess trotzdem als aktuell, mit seiner Sprache), und die Schreibwege des Dialogs. Nur die letzte Lesung
 * der Zeilen zählt.
 */
export const useWorkflowSkillsStore = defineStore('workflow-skills', () => {
  const rows = shallowRef<Record<string, SkillRow>>({})
  let items: readonly Entry[] = []
  let language: Language = 'de'
  let generation = 0

  function state(request: SkillRequest) {
    return settle<SkillStatus>(() => api.workflows.skillState(request))
  }

  async function refreshRows(next: readonly Entry[], app: Language) {
    items = next
    language = app
    const token = ++generation
    const entries = skillEntries(next)
    const read = await Promise.all(
      entries.map(
        async (entry) =>
          [entry.id, skillRow(await state({ id: entry.id, version: entry.version ?? '', language: app }))] as const
      )
    )
    if (token !== generation) return
    rows.value = Object.fromEntries(read.flatMap(([id, row]) => (row ? [[id, row]] : [])))
  }

  /** Die Ziele der verbundenen Anbieter; ohne Antwort beide. */
  async function connected(): Promise<SkillTarget[]> {
    const targets = await settle(() => api.providers.targets())
    return Array.isArray(targets)
      ? connectedTargets(targets.map((item) => String(item.instanceId)))
      : ['claude', 'agents']
  }

  async function after(results: (SkillWriteResult | undefined)[]) {
    await refreshRows(items, language)
    return results
  }

  /** Schreiben und Umbenennen je Ziel, gegen den Stand des gezeigten Diffs. */
  async function save(request: SkillRequest, replace: boolean, writes: TargetToken[], renames: TargetToken[]) {
    const results: (SkillWriteResult | undefined)[] = []
    if (writes.length)
      results.push(await settle(() => api.workflows.skillWrite({ ...request, replace, targets: writes })))
    if (renames.length)
      results.push(await settle(() => api.workflows.skillRename({ ...request, replace: false, targets: renames })))
    return after(results)
  }

  async function remove(id: string, replace: boolean, targets: (TargetToken & { folder: string })[]) {
    return after([await settle(() => api.workflows.skillRemove({ id, replace, targets }))])
  }

  return { rows, state, refreshRows, connected, save, remove }
})
