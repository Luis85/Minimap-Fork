/**
 * Die Daten und Aktionen des Reiters „Umgebung“ einer nativen Session (native-agent-sessions/57): Ordner, Branch und
 * Worktrees aus Environment-, Git-Branch- und Worktree-Store, Repository und Gedächtnis vom Hauptprozess
 * (`native.folderFacts`), die Anweisungen im Ordner und die Dateien aus derselben Abfrage wie der Umfang „Session“ der
 * Änderungsprüfung. Schreibt nichts; „Hinzufügen“ öffnet eine neue `AGENTS.md`, die erst beim Speichern entsteht.
 */
import { computed, inject, onMounted, onScopeDispose, ref, shallowRef, watch } from 'vue'
import type { NativeSnapshot } from '../../../shared/sessions/native-session'
import type { NativeChangeSet } from '../../../shared/sessions/native-changes'
import type { NativeFolderFacts } from '../../../shared/sessions/native-folder-facts'
import { entryInside, pathPlatformFor } from '../../../shared/path-containment'
import { api } from '../app/api'
import {
  folderParts,
  otherTrees,
  producedFiles,
  sessionBranch,
  type ProducedFile
} from '../sessions/native-environment'
import { useEditingStore } from '../stores/editing'
import { useEnvironmentStore } from '../stores/environment'
import { useExplorerStore } from '../stores/explorer'
import { useGitBarStore } from '../stores/git-bar'
import { useGitBranchStore } from '../stores/git-branch'
import { useViewStore } from '../stores/view'
import { useWorktreesStore } from '../stores/worktrees'
import { deskKey } from './use-native-desk'
import { useOpenFile } from './use-open-file'

const INSTRUCTIONS = ['AGENTS.md', 'CLAUDE.md'] as const

/** `active`: Der Reiter ist zu sehen; beim Zurückkommen liest er neu. */
type Inputs = { snapshot: NativeSnapshot; cwd?: string | undefined; active?: boolean }

/** Der Ordner der Session: der des laufenden oder letzten Auftrags, sonst der beim Öffnen. */
function folderOf(props: Inputs): string | undefined {
  const { snapshot } = props
  const config = snapshot.phase === 'active' ? snapshot.config : snapshot.lastRun?.config
  return config?.cwd ?? props.cwd
}

async function settled<T>(reply: Promise<T>): Promise<T | undefined> {
  return reply.catch(() => undefined)
}

export function useNativeEnvironment(props: Inputs) {
  const platform = pathPlatformFor(api.host.id)
  const environment = useEnvironmentStore()
  const git = useGitBranchStore()
  const worktrees = useWorktreesStore()
  const explorer = useExplorerStore()
  const openFile = useOpenFile()
  const desk = inject(deskKey, undefined)
  onScopeDispose(git.watch())

  const root = computed(() => environment.environment?.path)
  const folder = computed(() => folderOf(props))
  /** Relativ zur Umgebung, `undefined` außerhalb; die Umgebung selbst ist `''`. */
  const inside = (path: string | undefined) =>
    path === undefined || root.value === undefined ? undefined : entryInside(root.value, path, platform)
  const prefix = computed(() => {
    const entry = inside(folder.value)
    return entry === undefined ? undefined : entry ? entry + '/' : ''
  })
  const branch = computed(() =>
    sessionBranch(folder.value, worktrees.worktrees, { path: root.value, branch: git.branch }, platform)
  )
  const trees = computed(() =>
    folder.value
      ? otherTrees(worktrees.worktrees, { folder: folder.value, root: root.value, rootBranch: git.branch }, platform)
      : []
  )

  const folderFacts = shallowRef<NativeFolderFacts>()
  /** Der Eintrag der Anweisungen, `null`: keine da; `undefined`: unbekannt (außerhalb, noch nicht oder nicht gelesen). */
  const instructions = ref<string | null>()
  const changes = shallowRef<NativeChangeSet>()
  const memoryFailed = ref(false)
  const files = computed(() => producedFiles(changes.value, root.value, platform))
  const edits = useEditingStore()

  /** Die Anweisungen im Ordner der Session; scheitert die Abfrage, bleibt der vorige Stand (kein falsches „Hinzufügen“). */
  async function readInstructions(): Promise<string | null | undefined> {
    const base = prefix.value
    if (base === undefined) return undefined
    const found = await settled(api.explorer.existingFiles(INSTRUCTIONS.map((name) => base + name)))
    if (!found) return instructions.value
    return found.find((entry) => entry !== null) ?? null
  }
  /** Zählt die Ladevorgänge: Nur der jüngste schreibt, eine späte Antwort überschreibt keine neuere. */
  let latest = 0
  async function load() {
    const run = ++latest
    const sessionId = props.snapshot.sessionId
    const [facts, changed, found] = await Promise.all([
      settled(api.native.folderFacts(sessionId)),
      settled(api.native.changes({ sessionId, scope: 'session' })),
      readInstructions()
    ])
    if (run !== latest) return
    folderFacts.value = facts && 'value' in facts ? facts.value : undefined
    changes.value = changed && 'value' in changed ? changed.value : undefined
    instructions.value = found
  }
  onMounted(() => void load())
  // Nach jedem Auftrag stimmt die Liste wieder mit der Änderungsprüfung überein. Getrennte Quellen: Ein gestreamter
  // Stand derselben Phase löst nichts aus.
  watch([() => props.snapshot.phase, folder, root], () => void load())
  // Der Reiter bleibt gemountet (`v-show`): Wer zurückkommt, sieht etwa, was in „Änderungen“ zurückgenommen wurde.
  watch(
    () => props.active,
    (active, before) => {
      if (active && before === false) void load()
    }
  )
  /** Die neue `AGENTS.md` aus „Hinzufügen“, solange sie im Editor auf ihr erstes Speichern wartet. */
  const added = ref<string>()
  // Verlässt sie den Zustand „neu“ (gespeichert oder ihr Feld zu), zeigt die Zeile wieder, was auf der Platte steht.
  watch(
    () => added.value !== undefined && edits.isNewFile(added.value),
    (pending, before) => {
      if (pending || !before) return
      added.value = undefined
      void load()
    }
  )

  const facts = computed(() => ({
    folder: folder.value ? { ...folderParts(folder.value), path: folder.value } : undefined,
    branch: branch.value,
    repository: folderFacts.value?.repository,
    trees: trees.value,
    instructions: instructions.value,
    /** Außerhalb der Umgebung lässt sich die Datei nicht in Minimap öffnen: die Zeile ohne Aktion. */
    instructionsOutside: folder.value !== undefined && prefix.value === undefined,
    memory: !!folderFacts.value?.memory
  }))

  const actions = {
    /** Ordner im Dateibaum von Minimap (Entscheidung im Lauf), außerhalb der Umgebung nichts. */
    canReveal: (path: string) => inside(path) !== undefined,
    revealFolder(path: string | undefined) {
      const entry = inside(path)
      if (entry !== undefined) explorer.showEntry(entry, true)
    },
    openBranch() {
      const bar = useGitBarStore()
      if (!bar.open) bar.toggle()
    },
    openRepository() {
      const url = folderFacts.value?.repository?.url
      if (url?.startsWith('https://')) api.app.openExternal({ url })
    },
    async openInstructions() {
      if (instructions.value) await openFile(instructions.value)
    },
    /** Eine neue `AGENTS.md` im Editor; geschrieben wird erst beim Speichern. */
    async addInstructions() {
      if (prefix.value === undefined || instructions.value !== null) return
      const path = prefix.value + INSTRUCTIONS[0]
      edits.startNewFile(path)
      added.value = path
      await openFile(path)
      // Kein Feld zeigt die Datei: Sonst bliebe sie „neu“, bis ein anderes Feld sie zufällig öffnet.
      if (!useViewStore().paneOfFile(path)) edits.forgetNewFile(path)
    },
    async openMemory() {
      const reply = await settled(api.native.openMemory(props.snapshot.sessionId))
      memoryFailed.value = !reply || 'reason' in reply
    },
    async openProduced(file: ProducedFile) {
      if (file.open) await openFile(file.open)
    },
    review: () => desk?.show('changes')
  }
  return { facts, files, memoryFailed, actions }
}

export type NativeEnvironmentView = ReturnType<typeof useNativeEnvironment>
