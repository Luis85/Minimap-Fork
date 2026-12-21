// Erzeugt aus src/shared/ (scripts/lib/extension-api-types.mjs); nicht von Hand ändern.
/**
 * Das C4-Modell der Architekturansicht (agent-driven-interactions/49, specs/gestaltung-c4.md,
 * Kurzformat `architecture` in specs/mcp/quick.mjs). Ein Modell trägt Titel, den
 * Quellstand `revision`, Elemente, Beziehungen und Sichten mit stabilen IDs.
 * Versioniert wird es über `revision` (Stand der Belege) und die Fassung der
 * Interaktion im Transport, nicht über ein eigenes Feld im Inhalt.
 *
 * Hier steht nur die Form. Die fachlichen Regeln (Ebenen, Grenzen, Sichten)
 * prüfen `element-rules.ts` und `view-rules.ts`; gelesen wird über `read.ts`.
 * Keine Texte für die Oberfläche: Namen der Arten kommen aus dem Katalog.
 */
import * as v from 'valibot';
/** Elementarten: vier Ebenen (Person und System, Container, Komponente, Code) und Deployment. */
export declare const C4_ELEMENT_KINDS: readonly ["person", "system", "container", "component", "code", "node", "infra", "instance"];
export type C4ElementKind = (typeof C4_ELEMENT_KINDS)[number];
/** Die sieben Sichttypen: vier Ebenen und drei ergänzende Sichten. */
export declare const C4_VIEW_KINDS: readonly ["context", "container", "component", "code", "landscape", "dynamic", "deployment"];
export type C4ViewKind = (typeof C4_VIEW_KINDS)[number];
/** Die Felder des Modells, so auch im Inhalt des Kurztyps `architecture` neben `type`. */
export declare const c4ModelEntries: {
    title: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    revision: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
    elements: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        readonly kind: v.PicklistSchema<readonly ["person", "system", "container", "component", "code", "node", "infra", "instance"], undefined>;
        readonly description: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        readonly technology: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
        /** Die Grenze: das übergeordnete System, der Container, die Komponente oder der Knoten. */
        readonly parent: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>;
        /** Der Codebeleg `src/…:Zeile` am Stand `revision`; ohne ihn bleibt die Angabe eine Annahme. */
        readonly source: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
        /** Nur eine Instanz: das System oder der Container, den sie ausführt. */
        readonly ref: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        label: string;
        kind: "code" | "component" | "person" | "system" | "container" | "node" | "infra" | "instance";
        description: string;
        technology?: string | undefined;
        parent?: string | undefined;
        source?: string | undefined;
        ref?: string | undefined;
    }[], 1, undefined>, v.MaxLengthAction<{
        id: string;
        label: string;
        kind: "code" | "component" | "person" | "system" | "container" | "node" | "infra" | "instance";
        description: string;
        technology?: string | undefined;
        parent?: string | undefined;
        source?: string | undefined;
        ref?: string | undefined;
    }[], 50, undefined>]>;
    relations: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly from: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly to: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        /** Die Aktion, etwa „sendet Antwort“. */
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        /** Protokoll oder Aufrufart, etwa IPC oder stdio. */
        readonly protocol: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    }, undefined>, undefined>, v.MaxLengthAction<{
        id: string;
        from: string;
        to: string;
        label: string;
        protocol: string;
    }[], 100, undefined>]>;
    views: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly kind: v.PicklistSchema<readonly ["context", "container", "component", "code", "landscape", "dynamic", "deployment"], undefined>;
        readonly title: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        /** Das zentrale Element der Sicht; die Landschaft hat keines. */
        readonly scope: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>;
        /** Nur Deployment: die Umgebung, etwa „Lokal“. */
        readonly environment: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
        readonly members: v.SchemaWithPipe<readonly [v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>, v.MinLengthAction<string[], 1, undefined>, v.MaxLengthAction<string[], 50, undefined>]>;
        /** Die Beziehungen der Sicht; im Ablauf ist die Reihenfolge die Schrittfolge. */
        readonly links: v.SchemaWithPipe<readonly [v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>, v.MaxLengthAction<string[], 100, undefined>]>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        kind: "code" | "context" | "component" | "container" | "landscape" | "dynamic" | "deployment";
        title: string;
        scope?: string | undefined;
        environment?: string | undefined;
        members: string[];
        links: string[];
    }[], 1, undefined>, v.MaxLengthAction<{
        id: string;
        kind: "code" | "context" | "component" | "container" | "landscape" | "dynamic" | "deployment";
        title: string;
        scope?: string | undefined;
        environment?: string | undefined;
        members: string[];
        links: string[];
    }[], 50, undefined>]>;
};
export declare const c4ModelSchema: v.StrictObjectSchema<{
    title: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    revision: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
    elements: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        readonly kind: v.PicklistSchema<readonly ["person", "system", "container", "component", "code", "node", "infra", "instance"], undefined>;
        readonly description: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        readonly technology: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
        /** Die Grenze: das übergeordnete System, der Container, die Komponente oder der Knoten. */
        readonly parent: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>;
        /** Der Codebeleg `src/…:Zeile` am Stand `revision`; ohne ihn bleibt die Angabe eine Annahme. */
        readonly source: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
        /** Nur eine Instanz: das System oder der Container, den sie ausführt. */
        readonly ref: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        label: string;
        kind: "code" | "component" | "person" | "system" | "container" | "node" | "infra" | "instance";
        description: string;
        technology?: string | undefined;
        parent?: string | undefined;
        source?: string | undefined;
        ref?: string | undefined;
    }[], 1, undefined>, v.MaxLengthAction<{
        id: string;
        label: string;
        kind: "code" | "component" | "person" | "system" | "container" | "node" | "infra" | "instance";
        description: string;
        technology?: string | undefined;
        parent?: string | undefined;
        source?: string | undefined;
        ref?: string | undefined;
    }[], 50, undefined>]>;
    relations: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly from: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly to: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        /** Die Aktion, etwa „sendet Antwort“. */
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        /** Protokoll oder Aufrufart, etwa IPC oder stdio. */
        readonly protocol: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    }, undefined>, undefined>, v.MaxLengthAction<{
        id: string;
        from: string;
        to: string;
        label: string;
        protocol: string;
    }[], 100, undefined>]>;
    views: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly kind: v.PicklistSchema<readonly ["context", "container", "component", "code", "landscape", "dynamic", "deployment"], undefined>;
        readonly title: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        /** Das zentrale Element der Sicht; die Landschaft hat keines. */
        readonly scope: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>;
        /** Nur Deployment: die Umgebung, etwa „Lokal“. */
        readonly environment: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
        readonly members: v.SchemaWithPipe<readonly [v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>, v.MinLengthAction<string[], 1, undefined>, v.MaxLengthAction<string[], 50, undefined>]>;
        /** Die Beziehungen der Sicht; im Ablauf ist die Reihenfolge die Schrittfolge. */
        readonly links: v.SchemaWithPipe<readonly [v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>, v.MaxLengthAction<string[], 100, undefined>]>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        kind: "code" | "context" | "component" | "container" | "landscape" | "dynamic" | "deployment";
        title: string;
        scope?: string | undefined;
        environment?: string | undefined;
        members: string[];
        links: string[];
    }[], 1, undefined>, v.MaxLengthAction<{
        id: string;
        kind: "code" | "context" | "component" | "container" | "landscape" | "dynamic" | "deployment";
        title: string;
        scope?: string | undefined;
        environment?: string | undefined;
        members: string[];
        links: string[];
    }[], 50, undefined>]>;
}, undefined>;
export type C4Model = v.InferOutput<typeof c4ModelSchema>;
export type C4Element = C4Model['elements'][number];
export type C4Relation = C4Model['relations'][number];
export type C4View = C4Model['views'][number];
/**
 * Die Prüfung eines Modells schlägt mit genau einer dieser Regeln fehl,
 * immer mit dem JSON-Pointer auf die Stelle (ab dem Modell), nie mit Text.
 */
export declare const C4_RULES: readonly ["form", "too_large", "duplicate_id", "unknown_parent", "wrong_level", "parent_cycle", "missing_technology", "invalid_source", "instance_ref", "unknown_endpoint", "wrong_scope", "missing_environment", "duplicate_member", "unknown_member", "member_kind", "outside_boundary", "outside_environment", "missing_focus", "empty_flow", "unknown_relation", "hidden_link_end", "repeated_link"];
export type C4Rule = (typeof C4_RULES)[number];
/** Ein abgewiesenes Modell: Stelle als JSON-Pointer ab dem Modell und die verletzte Regel. */
export interface C4Problem {
    path: string;
    rule: C4Rule;
}
/** Ein Problem an einer Stelle. */
export declare const problem: (path: string, rule: C4Rule) => C4Problem;
