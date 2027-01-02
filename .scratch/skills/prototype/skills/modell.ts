/**
 * Zustand und Regeln des Clickdummys: Skills, geöffneter Entwurf, Dialog. Schreiben ist nur gespielt; welche Schritte
 * eine Vorschau verlangen, folgt D9 und ADR 0056.
 */
import { computed, reactive, ref } from 'vue'
import { useClickdummy } from '@clickdummy/kit'
import { manySkills, projectFiles, sampleSkills, tools, workflows, type Folder, type Skill } from './daten'

export type Dialog =
  | { kind: 'new' | 'rename' | 'duplicate' | 'delete' | 'compare' | 'detach'; id: string }
  | { kind: 'reference' | 'grant' | 'preview' | 'note' }
  /** `to`: der Skill, der danach öffnet; ohne ihn die Übersicht. */
  | { kind: 'leave'; to?: string | undefined }

export interface Reference {
  kind: 'file' | 'workflow' | 'tool'
  target: string
  missing: boolean
}

export const kindWords = { file: 'Datei', workflow: 'Workflow', tool: 'Werkzeug' } as const
export const agentWords: Record<Folder, string> = { claude: 'Claude Code', agents: 'Codex, Gemini' }
export const folderPaths: Record<Folder, string> = { claude: '.claude/skills', agents: '.agents/skills' }

/** Verweise im Text: Links auf Dateien und Workflows, Werkzeuge als Code. */
export function referencesIn(text: string): Reference[] {
  const links = [...text.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1] ?? '')
  const found = links.map((path): Reference => {
    const workflow = /^\.minimap\/workflows\/(.+)\.bpmn$/.exec(path)?.[1]
    if (workflow) return { kind: 'workflow', target: workflow, missing: !workflows.includes(workflow) }
    return { kind: 'file', target: path, missing: !projectFiles.includes(path) }
  })
  const used = tools.filter((tool) => text.includes('`' + tool + '`'))
  return [...found, ...used.map((target): Reference => ({ kind: 'tool', target, missing: false }))]
}

/** Befehle, die schon beim Laden laufen (`` !`cmd` ``). */
export const embeddedIn = (text: string): string[] => [...text.matchAll(/!`([^`]+)`/g)].map((m) => m[1] ?? '')

/** Breit ist eine Freigabe ohne Eingrenzung in Klammern (D4). */
export const isBroad = (grant: string): boolean => /^Bash(\(\*\))?$/.test(grant) || /^(Edit|Write)$/.test(grant)

export const foldersOf = (skill: Skill): Folder[] => (['claude', 'agents'] as const).filter((f) => skill.text[f] !== undefined)
export const textOf = (skill: Skill): string => skill.text.claude ?? skill.text.agents ?? ''
export const isDiverging = (skill: Skill): boolean => foldersOf(skill).length === 2 && skill.text.claude !== skill.text.agents
export const openNotes = (skill: Skill) => skill.notes.filter((note) => !note.done)
export const missingIn = (skill: Skill) => referencesIn(textOf(skill)).filter((ref) => ref.missing)
export const runsAlone = (skill: Skill): boolean =>
  skill.grants.length + skill.hooks.length + embeddedIn(textOf(skill)).length > 0
/** Was an einem Skill zu tun ist, als Wörter; „ohne Rückfrage“ gehört nicht dazu, es ist eine Eigenschaft. */
export function workWords(skill: Skill): string[] {
  const notes = openNotes(skill).length
  const missing = missingIn(skill).length
  return [
    notes ? (notes === 1 ? '1 Notiz' : `${notes} Notizen`) : '',
    isDiverging(skill) ? 'abweichend' : '',
    missing ? (missing === 1 ? 'Verweis fehlt' : `${missing} Verweise fehlen`) : ''
  ].filter(Boolean)
}

/** Läufe gibt es in der ersten Version nur aus Claude Code (D22). */
export const isCounted = (skill: Skill): boolean => skill.text.claude !== undefined
export const runWords = (runs: number): string => `${runs} ${runs === 1 ? 'Lauf' : 'Läufe'}`

function initialSkills(): Skill[] {
  const workbench = useClickdummy()
  if (workbench.isOn('leer')) return []
  const skills = workbench.load ? manySkills() : sampleSkills()
  if (workbench.isOn('lange-namen')) {
    const [, , release] = skills
    if (release) {
      release.name = 'release-notes-fuer-alle-pakete-und-erweiterungen-schreiben'
      release.description =
        'Schreibt Release Notes für jedes Paket und jede Erweiterung aus den Commits seit dem letzten Tag, geordnet nach Neu, Verbessert und Behoben, und ergänzt das Änderungsprotokoll.'
    }
  }
  return skills
}

function createModel() {
  const skills = reactive(initialSkills())
  const view = ref<'list' | 'editor' | 'session'>('list')
  const onlyWork = ref(false)
  const openId = ref('')
  const draft = reactive({ description: '', text: '', grants: [] as string[], line: 0 })
  const dialog = ref<Dialog>()
  const saved = ref<string[]>([])
  const recent = ref(['commit-text', 'release-notes', 'tests-ergaenzen', 'api-doku', 'uebersetzen'])
  const skill = computed(() => skills.find((entry) => entry.id === openId.value))
  /** Eine Abweichung wird zuerst aufgelöst (D6), sonst ginge beim Übernehmen ein Entwurf verloren. */
  const readOnly = computed(() => skill.value?.place !== 'project' || isDiverging(skill.value))
  const grantsChanged = computed(() => !!skill.value && draft.grants.join('\n') !== skill.value.grants.join('\n'))
  const dirty = computed(
    () =>
      !!skill.value &&
      (draft.text !== textOf(skill.value) || draft.description !== skill.value.description || grantsChanged.value)
  )

  function open(id: string) {
    const found = skills.find((entry) => entry.id === id)
    if (!found) return
    openId.value = id
    Object.assign(draft, { description: found.description, text: textOf(found), grants: [...found.grants], line: 0 })
    saved.value = []
    view.value = 'editor'
  }
  function write() {
    const entry = skill.value
    if (!entry) return
    const folders = foldersOf(entry)
    for (const folder of folders) entry.text[folder] = draft.text
    entry.description = draft.description
    recent.value = [entry.id, ...recent.value.filter((id) => id !== entry.id)]
    entry.grants = [...draft.grants]
    entry.uncommitted = true
    saved.value = folders.map((folder) => `${folderPaths[folder]}/${entry.name}/SKILL.md`)
    dialog.value = undefined
  }
  /** Freigaben ändern sich nur mit Vorschau (D9). */
  function save() {
    if (!skill.value || !dirty.value || readOnly.value) return
    if (grantsChanged.value) dialog.value = { kind: 'preview' }
    else write()
  }
  function insert(text: string) {
    const lines = draft.text.split('\n')
    const at = draft.line ? Math.min(draft.line, lines.length) - 1 : Math.max(0, lines.length - 2)
    lines[at] = [lines[at], text].filter(Boolean).join(' ')
    draft.text = lines.join('\n')
  }
  function add(name: string, description: string, folders: Folder[], text = `# ${name}\n\n`) {
    skills.push({
      id: name,
      name,
      description,
      text: Object.fromEntries(folders.map((folder) => [folder, text])),
      place: 'project',
      grants: [],
      hooks: [],
      files: [],
      notes: [],
      usage: { last: '', changed: 'heute', since: 0, before: 0, notesBefore: 0 },
      usedBy: [],
      uncommitted: true
    })
    skills.sort((a, b) => a.name.localeCompare(b.name))
    recent.value.unshift(name)
    open(name)
  }
  function remove(id: string) {
    skills.splice(
      skills.findIndex((entry) => entry.id === id),
      1
    )
    view.value = 'list'
  }
  function leave(to?: string) {
    if (to) open(to)
    else view.value = 'list'
  }
  /** Zur Übersicht oder zu einem anderen Skill; mit ungespeichertem Text erst nach der Rückfrage. */
  function go(to?: string) {
    if (view.value === 'editor' && dirty.value) dialog.value = { kind: 'leave', to }
    else leave(to)
  }
  return { skills, view, onlyWork, skill, draft, dialog, saved, readOnly, grantsChanged, dirty, open, write, save, insert, add, remove, go, leave, recent }
}

let model: ReturnType<typeof createModel> | undefined
/** Ein Modell für alle Teile des Clickdummys. */
export const useModel = (): ReturnType<typeof createModel> => (model ??= createModel())
