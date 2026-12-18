// Fake-Daten und Aktionen des Clickdummys (D1–D24): Designsysteme, Prototypen, Sessions, nichts wird geschrieben.
// Was die App schreiben würde, steht als Zeile im Protokoll (`log`), wie das Panel es für den Transport tut.
import { inject, reactive, type InjectionKey } from 'vue'
import type { Texts } from './texte'
import type { SessionStatus } from '@src/shared/session'

export interface FakeSession {
  title: string
  status: SessionStatus
}

export interface Tokens {
  colors: Record<string, string>
  font: string
  radius: string
  components: string[]
}

export interface DesignSystem {
  id: string
  name: string
  /** Ordner unter `.minimap/studio/design-systems/`. */
  folder: string
  /** Verknüpfte Datei an ihrem Ort (D13), sonst `DESIGN.md` im Ordner. */
  linkedFile?: string
  valid: boolean
  inWorktree: boolean
  session?: FakeSession
  tokens: Tokens
  hasPreview: boolean
  notes: string[]
}

export type ProtoState = 'current' | 'changed' | 'waiting' | 'sent' | 'no-session' | 'tokens-waiting'

export interface FakePrototype {
  id: string
  name: string
  source: string
  designSystem: string | null
  state: ProtoState
  session?: FakeSession
  openNotes: number
}

export type Dialog =
  | { kind: 'describe' | 'derive' }
  | { kind: 'import' }
  | { kind: 'duplicate'; from: string }
  | { kind: 'link'; file: string }
  | { kind: 'delete'; id: string }
  | { kind: 'choose'; prototype: string }

const portal: Tokens = {
  colors: { primary: '#1f5fd1', surface: '#ffffff', ground: '#f3f5f9', text: '#18202e', muted: '#5b6678', danger: '#c23934' },
  font: 'system-ui, sans-serif',
  radius: '8px',
  components: ['Button', 'Input', 'Badge', 'Card', 'Table']
}
const marketing: Tokens = {
  colors: { primary: '#d1491f', surface: '#fffaf5', ground: '#fbeee2', text: '#2a1a12', muted: '#7a5b4b', danger: '#b3261e' },
  font: 'Georgia, serif',
  radius: '2px',
  components: ['Button', 'Badge', 'Card']
}
const minimap: Tokens = {
  colors: { primary: '#b7ceff', surface: '#1a1f27', ground: '#111419', text: '#ebeff5', muted: '#a4afbf', danger: '#ff8a80' },
  font: 'system-ui, sans-serif',
  radius: '6px',
  components: ['Button', 'Input', 'Badge', 'Card']
}

const free = (title: string): FakeSession => ({ title, status: 'free' })
const running = (title: string): FakeSession => ({ title, status: 'running' })
const needsYou = (title: string): FakeSession => ({ title, status: 'needs-you' })

function systems(options: Options): DesignSystem[] {
  const long = options.long ? ' für das Kundenportal mit sehr langem Namen und Untertitel' : ''
  const list: DesignSystem[] = [
    {
      id: 'ds-portal',
      name: 'Kundenportal' + long,
      folder: '.minimap/studio/design-systems/ds-01jfx2k9a7-portal',
      valid: true,
      inWorktree: options.worktree,
      session: free('Designsystem Kundenportal'),
      tokens: portal,
      hasPreview: true,
      notes: ['Badge „Überfällig“ hat zu wenig Kontrast', 'Tabellenzeilen enger setzen']
    },
    {
      id: 'ds-marketing',
      name: 'Marketing',
      folder: '.minimap/studio/design-systems/ds-01jfx3m2qd-marketing',
      valid: !options.invalid,
      inWorktree: false,
      session: running('Marketing-Seiten'),
      tokens: marketing,
      hasPreview: true,
      notes: []
    }
  ]
  if (options.linkedRoot)
    list.push({
      id: 'ds-minimap',
      name: 'Minimap',
      folder: '.minimap/studio/design-systems/ds-01jfx4c0vw-minimap',
      linkedFile: 'DESIGN.md',
      valid: true,
      inWorktree: false,
      tokens: minimap,
      hasPreview: true,
      notes: []
    })
  for (let i = 1; options.load && i <= 12; i++)
    list.push({
      id: `ds-load-${i}`,
      name: `Produktlinie ${i}`,
      folder: `.minimap/studio/design-systems/ds-01jfx5load${i}`,
      valid: i !== 7,
      inWorktree: i === 3,
      ...(i % 2 ? { session: free(`Produktlinie ${i}`) } : {}),
      tokens: i % 2 ? portal : marketing,
      hasPreview: i !== 5,
      notes: []
    })
  return list
}

function prototypes(options: Options): FakePrototype[] {
  const list: FakePrototype[] = [
    { id: 'pr-rechnungen', name: 'Rechnungen', source: '.scratch/kundenportal/prototype/rechnungen/clickdummy.html', designSystem: 'ds-portal', state: 'changed', session: free('Rechnungen überarbeiten'), openNotes: 2 },
    { id: 'pr-profil', name: 'Profil', source: '.scratch/kundenportal/prototype/profil/clickdummy.html', designSystem: 'ds-portal', state: 'changed', session: running('Profil und Adressen'), openNotes: 0 },
    { id: 'pr-login', name: 'Anmeldung', source: '.scratch/kundenportal/prototype/login/clickdummy.html', designSystem: 'ds-portal', state: 'changed', openNotes: 1 },
    { id: 'pr-dashboard', name: 'Übersicht', source: 'http://localhost:5173/', designSystem: 'ds-portal', state: 'tokens-waiting', session: needsYou('Dashboard'), openNotes: 0 },
    { id: 'pr-landing', name: 'Landingpage', source: '.scratch/marketing/prototype/landing/clickdummy.html', designSystem: 'ds-marketing', state: 'current', session: free('Landingpage'), openNotes: 0 },
    { id: 'pr-alt', name: 'Alter Checkout', source: '.scratch/kundenportal/prototype/checkout/clickdummy.html', designSystem: null, state: 'current', session: free('Checkout'), openNotes: 3 }
  ]
  for (let i = 1; options.load && i <= 34; i++)
    list.push({
      id: `pr-load-${i}`,
      name: `Ansicht ${i}`,
      source: `.scratch/kundenportal/prototype/ansicht-${i}/clickdummy.html`,
      designSystem: i <= 12 ? 'ds-portal' : `ds-load-${(i % 12) + 1}`,
      state: i % 3 ? 'current' : 'changed',
      ...(i % 4 ? { session: i % 5 ? free(`Ansicht ${i}`) : running(`Ansicht ${i}`) } : {}),
      openNotes: i % 6
    })
  return list
}

export interface Options {
  load: boolean
  invalid: boolean
  worktree: boolean
  long: boolean
  empty: boolean
  tooLarge: boolean
  linkedRoot: boolean
}

export function createModel(options: Options, record: (entry: { channel: string; payload: unknown; path?: string }) => void) {
  const state = reactive({
    systems: options.empty ? [] : systems(options),
    prototypes: options.empty ? [] : prototypes(options),
    defaultId: options.empty ? null : ('ds-portal' as string | null),
    /** Vorhandene `DESIGN.md` ohne Designsystem (D13). */
    unset: options.linkedRoot ? ['docs/brand/DESIGN.md'] : ['DESIGN.md', 'docs/brand/DESIGN.md'],
    /** Geöffnete Tabs: Designsysteme und Prototypen über ihre ID. */
    tabs: [] as string[],
    active: null as string | null,
    column: 'prototypes' as 'notes' | 'prototypes',
    dialog: null as Dialog | null,
    ideaOpen: false
  })

  const system = (id: string | null | undefined) => state.systems.find((s) => s.id === id)
  const prototype = (id: string | null | undefined) => state.prototypes.find((p) => p.id === id)
  const linked = (id: string) => state.prototypes.filter((p) => p.designSystem === id)
  const write = (line: string) => {
    const [path = line, what = ''] = line.split('  ')
    record({ channel: 'studio.designSystems (Entwurf)', payload: what, path })
  }

  function open(id: string) {
    if (!state.tabs.includes(id)) state.tabs.push(id)
    state.active = id
    state.ideaOpen = false
  }
  function closeTab(id: string) {
    state.tabs = state.tabs.filter((t) => t !== id)
    if (state.active === id) state.active = state.tabs.at(-1) ?? null
  }
  function makeDefault(id: string) {
    state.defaultId = id
    write(`.minimap/studio/design-systems.json  default = ${id}`)
  }
  function deliver(p: FakePrototype) {
    if (!p.session) return (p.state = 'no-session')
    write(`.minimap/studio/handoffs/ho-${p.id}.md  Übernehmen: ${system(p.designSystem)?.name ?? ''}`)
    if (p.session.status === 'free') {
      p.state = 'sent'
      p.session.status = 'running'
      setTimeout(() => {
        if (p.state !== 'sent' || !p.session) return
        p.state = 'current'
        p.session.status = 'free'
        write(`.minimap/studio/prototypes/${p.id}.json  design_system.guidance_hash aktualisiert`)
      }, 2500)
    } else p.state = 'waiting'
  }
  function apply(id: string) {
    const p = prototype(id)
    if (p) deliver(p)
  }
  function ignore(id: string) {
    const p = prototype(id)
    if (!p) return
    p.state = 'current'
    write(`.minimap/studio/prototypes/${p.id}.json  design_system.guidance_hash gesetzt (ignoriert)`)
  }
  function applyAll(id: string) {
    for (const p of linked(id)) if (p.state === 'changed') deliver(p)
  }
  function choose(prototypeId: string, systemId: string | null) {
    const p = prototype(prototypeId)
    if (!p) return
    p.designSystem = systemId
    p.state = 'current'
    write(`.minimap/studio/prototypes/${p.id}.json  design_system = ${systemId ?? 'null'}, Token-Block ersetzt`)
  }
  function add(name: string, options: { session?: boolean; linkedFile?: string; copyOf?: string }) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 20) || 'neu'
    const base = system(options.copyOf)
    const entry: DesignSystem = {
      id: `ds-${slug}-${state.systems.length}`,
      name,
      folder: `.minimap/studio/design-systems/ds-01jfx9${slug}`,
      ...(options.linkedFile ? { linkedFile: options.linkedFile } : {}),
      valid: true,
      inWorktree: false,
      ...(options.session ? { session: running(`Designsystem ${name}`) } : {}),
      tokens: base?.tokens ?? portal,
      hasPreview: !options.session,
      notes: []
    }
    state.systems.push(entry)
    if (!state.defaultId) state.defaultId = entry.id
    write(`${entry.folder}/  ${options.linkedFile ? `verknüpft mit ${options.linkedFile}` : options.copyOf ? 'Kopie' : 'angelegt'}`)
    open(entry.id)
    return entry
  }
  function remove(id: string, moveTo: string) {
    for (const p of linked(id)) choose(p.id, moveTo)
    const gone = system(id)
    state.systems = state.systems.filter((s) => s.id !== id)
    closeTab(id)
    write(`${gone?.folder ?? id}/  gelöscht`)
  }

  function addIdea(name: string, systemId: string | null) {
    const id = `pr-idee-${state.prototypes.length}`
    state.prototypes.unshift({ id, name, source: `.minimap/studio/ideas/${id}/v1.html`, designSystem: systemId, state: 'current', openNotes: 0 })
    write(`.minimap/studio/prototypes/${id}.json  design_system = ${systemId ?? 'null'}, Fassung 1 mit Token-Block`)
    open(id)
  }

  return { options, addIdea, state, system, prototype, linked, open, closeTab, makeDefault, apply, ignore, applyAll, choose, add, remove, write }
}

export type Model = ReturnType<typeof createModel>

export const modelKey: InjectionKey<{ model: Model; t: Texts }> = Symbol('design-systems')

/** Modell und Texte für die Teile des Entwurfs, bereitgestellt von `Studio.vue`. */
export function useModel(): { model: Model; t: Texts } {
  const found = inject(modelKey)
  if (!found) throw new Error('useModel() nur unter Studio.vue')
  return found
}
