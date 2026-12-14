/**
 * Die Kopfzeile je Bereich der Seitenleiste (app-rahmen/66, Plan
 * `.scratch/app-rahmen/specs/seitenleiste.md`, Entscheidungen 12 und 17; Clickdummy
 * Variante D, `headingD`, `showsOverview` und `showsDetail`). Reine Entscheidung ohne Vue:
 * Ist der Name ein Weg zur Übersicht, steht sie gerade im Hauptbereich, und ist ein
 * Eintrag des Bereichs offen, dem der Pfeil zurück gilt?
 */
import type { RibbonArea } from '../../../shared/ribbon-areas'

/** Was der Hauptbereich zeigt, so weit es für die Kopfzeile zählt (Store `view.ts`). */
export interface HeadingView {
  /** Die Art der Ansicht (`view.kind`). */
  kind: string
  /** Das geöffnete Epic im Feature Backlog. */
  epic?: string | undefined
  /** Ein Lauf, ein gewählter oder ein neuer Workflow auf der Seite Workflows. */
  run?: string | undefined
  definition?: string | undefined
  create?: boolean | undefined
  /** Ein Feld zeigt eine Session, oder eine neue startet. */
  sessionOpen: boolean
}

/** Der Name als Knopf: `current` heißt, die Übersicht steht; `back`, ein Eintrag ist offen. */
interface HeadingLink {
  current: boolean
  back: boolean
}

const workflowItem = (view: HeadingView): boolean => !!(view.run || view.definition || view.create)

/**
 * Je Bereich mit Übersicht, wann sie steht und wann ein Eintrag offen ist. Workspace (die
 * Felder sind schon die Seite), Dateien und Worktrees fehlen: Ihr Name bleibt Text. Die
 * Inbox zeigt Liste und Nachricht auf einer Seite, Studio bekommt den Pfeil erst mit einer
 * Übersicht ohne gewählten Prototyp (Spec, Offen).
 */
const RULES: Partial<Record<RibbonArea, (view: HeadingView) => HeadingLink>> = {
  sessions: (view) => ({ current: view.kind === 'grid', back: view.sessionOpen }),
  features: (view) => ({
    current: view.kind === 'features' && !view.epic,
    back: view.kind === 'board' || (view.kind === 'features' && !!view.epic)
  }),
  inbox: (view) => ({ current: view.kind === 'inbox', back: false }),
  workflows: (view) => {
    const here = view.kind === 'workflows'
    return { current: here && !workflowItem(view), back: here && workflowItem(view) }
  },
  studio: (view) => ({ current: view.kind === 'studio', back: false })
}

/** Der Name als Weg zur Übersicht, oder `undefined`: Er bleibt Text. */
export function headingLink(area: RibbonArea, view: HeadingView): HeadingLink | undefined {
  return RULES[area]?.(view)
}
