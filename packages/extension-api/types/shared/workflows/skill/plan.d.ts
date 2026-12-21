// Erzeugt aus src/shared/ (scripts/lib/extension-api-types.mjs); nicht von Hand ändern.
import type { WorkflowDefinition, WorkflowFlow, WorkflowNode } from '../model';
/** Wie ein Schritt erreicht wird: im normalen Fluss, nur über einen Fehlerpfad, nur beim Abbrechen
 * (Kompensation) oder gar nicht über einen Fluss. */
type Reach = 'flow' | 'error' | 'cancel' | 'other';
export interface PlannedStep {
    node: WorkflowNode;
    number: number;
    reach: Reach;
    /** Läuft in jedem Durchlauf ohne Fehler: auf keinem Zweig einer Entscheidung, auch sein Teilablauf nicht. */
    always: boolean;
}
/** Wohin ein Fluss führt, durch Start, Ende und einfache Gateways hindurch. */
export type Target = {
    kind: 'step';
    number: number;
    back: boolean;
    joins: boolean;
} | {
    kind: 'end';
    parentId: string | undefined;
    back: boolean;
};
export interface SkillPlan {
    steps: PlannedStep[];
    numberOf(id: string): number | undefined;
    /** Die Flüsse im normalen Ablauf, ohne die Pfade für Fehler und Zeitablauf. */
    exits(node: WorkflowNode): WorkflowFlow[];
    target(flow: WorkflowFlow): Target;
    flow(id: string): WorkflowFlow | undefined;
    /** Flüsse zurück (Korrekturschleifen), in der Reihenfolge der Definition. */
    backFlows: WorkflowFlow[];
    part(subprocessId: string): {
        first: number;
        last: number;
    } | undefined;
}
export declare function compensatedBy(node: WorkflowNode): string | undefined;
export declare function planSkill(doc: WorkflowDefinition): SkillPlan;
export {};
