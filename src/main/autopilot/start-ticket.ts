/**
 * Der Start eines Tickets ohne Klick (always-on-agents/03, Spec Q6, Q11–Q16,
 * Q24, Q33): zuerst der Worktree des Tickets (ein vorhandener, sonst ein neuer
 * mit Basis im aktuellen `HEAD` des Hauptordners), dann die Vorbereitung eines
 * neuen, dann `claude --bg` mit der Vorlage des Einstiegs `auto-ticket` oder
 * `auto-bug-ticket`, zuletzt `stage` und `sessions:` in der Kopie des Tickets
 * im Worktree, nie im Hauptordner. Nutzt die Bausteine des Starts aus dem
 * Dialog (`startNewSession`, `worktrees.create`, `worktrees.prepare`) und
 * ändert sie nicht. Keine Hooks, keine Änderung der Claude-Konfiguration.
 * Nie eine Ausnahme für das, was scheitern kann: Ein Fehler ist ein Grund aus
 * `UnattendedStartReason`, der Worktree bleibt (Q14).
 */
import { childEntry, type AbsolutePath, type EntryPath } from '../../shared/brands'
import {
  autopilotEntryOf,
  autopilotPermissionMode,
  autopilotTemplate,
  keptOutput,
  type AutopilotStartSettings,
  type UnattendedStartResult
} from '../../shared/autopilot/unattended-start'
import { promptForWorktree } from '../../shared/git/worktree-agent'
import type { PrepareResult } from '../../shared/git/worktree-preparation'
import { gitFolder } from '../../shared/git/worktrees'
import type { Language } from '../../shared/i18n'
import type { WorktreeForm } from '../../shared/new-session'
import { sessionMove } from '../../shared/workflow/board'
import { adoptsConfigPrompts, builtinTemplates } from '../../shared/workflow/builtin-templates'
import { readTicket } from '../../shared/workflow/markdown'
import type { Ticket, WorkflowConfig } from '../../shared/workflow/model'
import { relativePath } from '../../shared/workflow/paths'
import { fillPrompt, sessionName } from '../../shared/workflow/prompt'
import {
  mergeTemplates,
  templateTarget,
  type SessionTemplate,
  type TemplateLists
} from '../../shared/workflow/templates'
import { ticketTarget } from '../../shared/workflow/write-plan'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { Page } from '../ports/page'
import { startNewSession, type NewSessionDependencies, type StartInput } from '../sessions'
import { writeTicket, type BoardWrite } from '../workflow'

/** Was der Start ohne Klick braucht. Kommt aus dem Zusammenbau (app/compose.ts). */
export interface UnattendedStartDependencies extends NewSessionDependencies {
  /** Dazu, was ein Start ohne Dialog vom Worktree des Tickets wissen muss. */
  worktrees: NewSessionDependencies['worktrees'] & {
    /** Basis (aktueller `HEAD` des Hauptordners) und `<kurz>` für einen neuen Worktree, wie für den Dialog. */
    form(
      environmentPath: string,
      subject: { ticket?: string | undefined; feature?: string | undefined }
    ): Promise<WorktreeForm>
    /** Der Worktree, der dem Ticket schon gehört (Q12, Q24), aus einem frischen `git worktree list`. */
    ticketWorktree(environmentPath: string, ticket: string): Promise<string | undefined>
  }
  /** Die Konfiguration des Boards der Umgebung (aus `.minimap/workflow.json` oder lokal). */
  workflowConfigOf(environmentPath: AbsolutePath): Promise<WorkflowConfig>
  /** Die Session-Vorlagen der Umgebung und die lokalen. */
  templatesOf(environmentPath: AbsolutePath): Promise<TemplateLists>
  /** Der Zustand des Boards, für das Schreiben ins Ticket (`writeTicket`). */
  board: BoardWrite['state']
  language(): Language
  /**
   * Ein Fenster der Umgebung: Ihm ist die neue Session reserviert, bis es sie
   * anhängt (`beginStart`, wie bei jedem Start). Ohne Fenster startet nichts:
   * Der Autopilot lebt nur, solange eines offen ist (Q10).
   */
  ownerOf(environmentPath: AbsolutePath): Page | undefined
  /** Blendet die Claude-Konfiguration für diesen Startordner `auto` aus (Q15)? */
  autoModeHidden(startFolder: string): Promise<boolean>
}

/** Das Ticket unter `base`; `undefined`, wenn die Datei fehlt, nicht lesbar ist oder kein Ticket ist. */
async function ticketAt(files: EnvironmentFiles, base: AbsolutePath, entry: EntryPath): Promise<Ticket | undefined> {
  const read = await files.readText(base, entry)
  return 'reason' in read ? undefined : readTicket(entry, read.text, read.version)
}

/** Das Feature des Tickets für den Prompt: sein Ordner und ob es `spec.md` gibt. */
async function featureOf(files: EnvironmentFiles, base: AbsolutePath, config: WorkflowConfig, ticket: Ticket) {
  const root = relativePath(config.root)
  const path = root && childEntry(root, ticket.feature)
  if (path === undefined) return undefined
  const spec = childEntry(path, 'spec.md')
  return { path, hasSpec: spec !== undefined && (await files.kind(base, spec)) === 'file' }
}

/** Die Ausgabe einer gescheiterten Vorbereitung: was die Befehle schrieben, dazu was der Schritt nennt. */
function preparationOutput(captured: string, prepared: Exclude<PrepareResult, { ok: true }>): string {
  const named = 'approval' in prepared ? prepared.approval : 'files' in prepared ? prepared.files : []
  return keptOutput([captured.trimEnd(), ...named].filter(Boolean).join('\n'))
}

/** Was vor dem Worktree feststehen muss: Ticket, Vorlage, Auftrag, Zielspalte und das Fenster. */
interface StartPlan {
  entry: EntryPath
  ticket: Ticket
  config: WorkflowConfig
  owner: Page
  input: Omit<StartInput, 'permissionMode'>
  stage: string | undefined
}

/**
 * Prüft vor dem Worktree, was den Start verhindern würde, und baut Auftrag und
 * Zielspalte wie ein Start am Ticket ohne Dialog (`startTicketSession` in der
 * Oberfläche): Vorlage des Einstiegs, Prompt gefüllt und mit dem Absatz für den
 * Agenten (worktree-management/07), Zielspalte nach `sessionMove`.
 */
async function planStart(
  deps: UnattendedStartDependencies,
  environmentPath: AbsolutePath,
  ticketPath: string,
  existing: string | undefined,
  settings: AutopilotStartSettings
): Promise<StartPlan | Extract<UnattendedStartResult, { reason: string }>> {
  const config = await deps.workflowConfigOf(environmentPath)
  const entry = ticketTarget(config.root, ticketPath)
  // Hat das Ticket schon einen Worktree, gilt seine Fassung dort (worktree-management/12).
  const base = existing === undefined ? environmentPath : gitFolder(existing)
  const ticket = entry && (await ticketAt(deps.files, base, entry))
  if (!entry || !ticket) return { reason: 'ticket-unreadable' }
  const language = deps.language()
  const template = await templateOf(deps, environmentPath, { config, ticket, language }, settings)
  if (typeof template === 'string') return { reason: template }
  const owner = deps.ownerOf(environmentPath)
  if (!owner) return { reason: 'no-window' }
  const feature = await featureOf(deps.files, base, config, ticket)
  const filled = fillPrompt(template.prompt, { kind: 'ticket', ticket, feature }, config, language)
  const prompt = promptForWorktree(filled, { inWorktree: true, ticket: entry, language })
  const { model, effort } = settings
  return {
    entry,
    ticket,
    config,
    owner,
    input: { folder: '', name: sessionName(ticket), prompt, ...(model && { model }), ...(effort && { effort }) },
    stage: sessionMove(ticket, config, templateTarget(template, config))
  }
}

/**
 * Die Vorlage für das Ticket: Einstieg nach seinem Typ (`wrong-type` für einen
 * anderen als `task` und `bug`), dann die gewählte oder die Standardvorlage aus
 * den Dateien und dem eingebauten Satz, wie die Oberfläche sie anbietet.
 */
async function templateOf(
  deps: Pick<UnattendedStartDependencies, 'templatesOf'>,
  environmentPath: AbsolutePath,
  { config, ticket, language }: { config: WorkflowConfig; ticket: Ticket; language: Language },
  settings: AutopilotStartSettings
): Promise<SessionTemplate | 'wrong-type' | 'no-template'> {
  const entry = autopilotEntryOf(ticket.type)
  if (!entry) return 'wrong-type'
  const lists = await deps.templatesOf(environmentPath)
  const files = mergeTemplates(lists.repo, lists.local)
  const builtin = builtinTemplates(language, config, adoptsConfigPrompts(files))
  return autopilotTemplate(files, entry, builtin, settings.templates?.[entry]) ?? 'no-template'
}

/**
 * Ein neuer Worktree für das Ticket, vorbereitet wie aus dem Dialog
 * (worktree-management/04, 06): Basis ist der aktuelle `HEAD` des Hauptordners.
 */
async function newWorktree(
  { worktrees }: Pick<UnattendedStartDependencies, 'worktrees'>,
  environmentPath: AbsolutePath,
  { entry, ticket }: Pick<StartPlan, 'entry' | 'ticket'>
): Promise<{ path: string } | Extract<UnattendedStartResult, { reason: string }>> {
  const form = await worktrees.form(environmentPath, { ticket: entry, feature: ticket.feature })
  if (form.unavailable || !form.names || form.base === undefined) return { reason: 'worktree-unavailable' }
  const created = await worktrees.create(environmentPath, {
    kind: 'new',
    base: form.base,
    ticket: entry,
    feature: ticket.feature,
    short: form.short
  })
  if ('reason' in created) return { reason: 'worktree-failed', worktreeReason: created.reason }
  return prepared({ worktrees }, environmentPath, created.path)
}

/**
 * Bereitet den Worktree vor. Die Befehle laufen nur, wenn der Nutzer sie für
 * den Ordner schon zugelassen hat (Q34); sonst ist das eine gescheiterte
 * Vorbereitung. Für einen neuen Worktree und für „Erneut starten“ nach
 * *Vorbereitung gescheitert* (`prepare` in den Einstellungen, always-on-agents/04).
 */
async function prepared(
  { worktrees }: Pick<UnattendedStartDependencies, 'worktrees'>,
  environmentPath: AbsolutePath,
  path: string
): Promise<{ path: string } | Extract<UnattendedStartResult, { reason: string }>> {
  const folder = gitFolder(path)
  let captured = ''
  const result = await worktrees.prepare(
    environmentPath,
    folder,
    await worktrees.agentWorktreeOf(environmentPath, folder),
    {
      phase: () => {},
      output: (text) => {
        captured = keptOutput(captured + text)
      }
    }
  )
  if (result.ok) return { path }
  return { reason: 'prepare-failed', worktree: path, output: preparationOutput(captured, result) }
}

/** Ob die Claude-Konfiguration `auto` ausblendet; lässt sie sich nicht lesen, gilt sie als nicht ausblendend. */
async function autoHidden(deps: Pick<UnattendedStartDependencies, 'autoModeHidden'>, folder: string) {
  try {
    return await deps.autoModeHidden(folder)
  } catch {
    return false
  }
}

/**
 * Startet das Ticket `ticketPath` (relativ zur Umgebung) ohne Klick, mit
 * Modell, Effort, Berechtigungsmodus und Vorlage aus `settings`. Gibt die
 * Session zurück, damit der Wächter sie als „automatisch“ kennzeichnen kann
 * (always-on-agents/06), oder einen Grund mit der Ausgabe des gescheiterten
 * Schritts (Q33).
 */
export async function startTicketUnattended(
  deps: UnattendedStartDependencies,
  environmentPath: AbsolutePath,
  ticketPath: string,
  settings: AutopilotStartSettings = {}
): Promise<UnattendedStartResult> {
  const relative = relativePath(ticketPath)
  const existing = relative === undefined ? undefined : await deps.worktrees.ticketWorktree(environmentPath, relative)
  const plan = await planStart(deps, environmentPath, ticketPath, existing, settings)
  if ('reason' in plan) return plan
  const place =
    existing === undefined
      ? await newWorktree(deps, environmentPath, plan)
      : settings.prepare
        ? await prepared(deps, environmentPath, existing)
        : { path: existing }
  if ('reason' in place) return place
  const permissionMode = autopilotPermissionMode(settings.permissionMode, await autoHidden(deps, place.path))
  // Lief `claude --bg` schon, sucht die App nur noch die Session: Sie kann trotzdem laufen.
  const progress = { launched: false }
  const started = await startNewSession(
    deps,
    environmentPath,
    { ...plan.input, permissionMode },
    plan.owner,
    (phase) => {
      if (phase === 'discovering') progress.launched = true
    },
    undefined,
    { kind: 'existing', path: place.path }
  )
  if (!started.ok) {
    return {
      reason: 'start-failed',
      worktree: place.path,
      output: keptOutput(started.failure.message),
      failure: started.failure.kind,
      ...(progress.launched && { launched: true as const })
    }
  }
  const write: BoardWrite = {
    state: deps.board,
    files: deps.files,
    environmentPath,
    config: plan.config,
    language: deps.language()
  }
  // In die Kopie im Worktree, nie in den Hauptordner (Q11, Q12); ohne `hash`: auf dem Stand, den es dort liest.
  const linked = await writeTicket(
    write,
    plan.entry,
    undefined,
    { kind: 'linkSession', sessionId: started.sessionId, stage: plan.stage },
    gitFolder(place.path)
  )
  return { sessionId: started.sessionId, worktree: place.path, linked: linked.kind === 'saved' }
}
