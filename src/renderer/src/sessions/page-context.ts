/**
 * Was die sichtbare Seite des Hauptbereichs ist, ohne Vue: für den Composer der rechten
 * Seitenleiste, der weiß, was der Nutzer sieht, es dem Auftrag mitgibt und dazu passende
 * Schnellaktionen anbietet. Die Seiten selbst liefern weitere Angaben über `facts`.
 */
import type { Messages } from '../../../shared/i18n'

type PageContextKind = keyof Messages['sidebar']['pageContext']['pages']
type QuickAction = keyof Messages['sidebar']['pageContext']['actions']

export interface PageContext {
  kind: PageContextKind
  /** Was die Seite zeigt: Datei, Session, Feature, Name der Seite. */
  subject?: string | undefined
  /** Die Datei der Seite relativ zum Ordner der Umgebung; sie geht als Verweis mit. */
  file?: string | undefined
  /** Weitere Angaben der Seite, etwa ein Filter oder die Auswahl, je eine Zeile. */
  facts: string[]
}

/** Was die Ansicht beiträgt; die Store-Seite löst Titel und Pfade auf. */
export type PageSource =
  | { kind: 'grid' | 'features' | 'workflows' | 'review' | 'worktree' | 'board' | 'page'; subject?: string | undefined }
  | { kind: 'file' | 'diff'; subject: string; file?: string | undefined }
  | { kind: 'session' | 'shell' | 'run'; subject: string }

const actions: Record<PageContextKind, QuickAction[]> = {
  grid: ['sessionsStatus'],
  file: ['explainFile', 'reviewFile'],
  session: ['summarizeSession'],
  shell: ['explainTerminal'],
  diff: ['reviewDiff', 'commitMessage'],
  run: ['summarizeSession'],
  board: ['nextTicket', 'featureStatus'],
  features: ['prioritize'],
  workflows: ['explainPage'],
  review: ['reviewDiff'],
  worktree: ['sessionsStatus'],
  page: ['explainPage']
}

export function pageContext(source: PageSource, facts: readonly string[] = []): PageContext {
  return {
    kind: source.kind,
    subject: source.subject,
    file: 'file' in source ? source.file : undefined,
    facts: [...facts]
  }
}

/** Die Schnellaktionen der Seite, die wichtigste zuerst. */
export function quickActions(context: PageContext | undefined): QuickAction[] {
  return context ? actions[context.kind] : []
}

/** Kurz für den Chip: Art der Seite und was sie zeigt. */
export function pageLabel(context: PageContext, words: Messages['sidebar']['pageContext']): string {
  const page = words.pages[context.kind]
  return context.subject ? page + ' · ' + context.subject : page
}

/** Der Text, den der Auftrag als Kontext mitbekommt (höchstens 4096 Zeichen, wie ein Zitat). */
export function pageQuote(context: PageContext, words: Messages['sidebar']['pageContext']): string {
  const lines = [words.heading, pageLabel(context, words), ...context.facts]
  return lines.join('\n').slice(0, 4096)
}

/** Der Pfad einer Datei relativ zur Umgebung; außerhalb der Umgebung keiner. */
export function entryOf(path: string, root: string | undefined): string | undefined {
  const normalized = path.replaceAll('\\', '/')
  if (!/^([a-zA-Z]:)?\//.test(normalized)) return normalized || undefined
  const base = root?.replaceAll('\\', '/').replace(/\/$/, '')
  if (!base || !normalized.toLowerCase().startsWith(base.toLowerCase() + '/')) return undefined
  return normalized.slice(base.length + 1) || undefined
}
