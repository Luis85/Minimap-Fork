// Erzeugt aus src/shared/ (scripts/lib/extension-api-types.mjs); nicht von Hand ändern.
/**
 * Der Compose-Grundbaum (agent-driven-interactions/11, vertrag.md „Compose verwendet einen typisierten
 * Komponentenbaum mit stabilen IDs“, Q61): oben eine Liste von Knoten; ein Knoten ist ein Blatt (Auswahl,
 * Ranking, Slider) oder ein Schrittknoten, dessen Schritte nur Blätter tragen. Tiefer geht es nicht, Schritte in
 * Schritten gibt es nicht. Alle IDs (Knoten, Schritte, Blätter) sind im ganzen Baum eindeutig; ein Blatt ist
 * Pflicht, außer es heißt `optional`.
 *
 * Die Antwort ist ein Objekt mit einem Wert je Blatt-ID: bei der Auswahl die Option, beim Ranking alle Einträge
 * in der gewählten Reihenfolge, beim Slider eine ganze Zahl auf seinem Raster. Ein unberührtes Ranking oder ein
 * unberührter Slider ist keine Antwort: Es gibt keine Vorauswahl, auch keine Standardreihenfolge.
 *
 * Gestaltet in Ticket 11 (vom Writer festgelegt, im Bericht genannt); der Baum trägt keine Pfade, kein HTML und
 * keinen Code.
 */
import * as v from 'valibot';
/** Höchstens so viele Blätter hat ein Baum, so viele Knoten oben und so viele Schritte ein Schrittknoten. */
export declare const COMPOSE_LIMITS: {
    readonly leaves: 20;
    readonly nodes: 20;
    readonly steps: 10;
    readonly options: 20;
    readonly sliderPositions: 1000;
};
declare const leafSchema: v.VariantSchema<"kind", [v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"choice", undefined>;
    readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly options: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        readonly description: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        label: string;
        description?: string | undefined;
    }[], number, undefined>, v.MaxLengthAction<{
        id: string;
        label: string;
        description?: string | undefined;
    }[], number, undefined>]>;
    readonly recommendedId: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>;
    readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"ranking", undefined>;
    readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly items: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        readonly description: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        label: string;
        description?: string | undefined;
    }[], number, undefined>, v.MaxLengthAction<{
        id: string;
        label: string;
        description?: string | undefined;
    }[], number, undefined>]>;
    readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"slider", undefined>;
    readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly min: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>]>;
    readonly max: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>]>;
    readonly step: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>]>, v.MinValueAction<number, 1, undefined>]>, undefined>;
    readonly unit: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
    readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"compare", undefined>;
    readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly versions: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly label: v.GenericSchema<string>;
        readonly text: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, 20000, undefined>]>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        label: string;
        text: string;
    }[], 2, undefined>, v.MaxLengthAction<{
        id: string;
        label: string;
        text: string;
    }[], 2, undefined>]>;
    readonly recommendedId: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>;
    readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"text", undefined>;
    readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly singleLine: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
    readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"plan", undefined>;
    readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly items: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        readonly minutes: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 1440, undefined>]>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        label: string;
        minutes: number;
    }[], 1, undefined>, v.MaxLengthAction<{
        id: string;
        label: string;
        minutes: number;
    }[], 50, undefined>]>;
    readonly limit: v.ExactOptionalSchema<v.StrictObjectSchema<{
        readonly minutes: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 1440, undefined>]>;
        readonly leafId: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>, undefined>;
    }, undefined>, undefined>;
    readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"many", undefined>;
    readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly options: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        readonly description: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        label: string;
        description?: string | undefined;
    }[], 1, undefined>, v.MaxLengthAction<{
        id: string;
        label: string;
        description?: string | undefined;
    }[], 50, undefined>]>;
    readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"single", undefined>;
    readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly options: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        readonly description: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        label: string;
        description?: string | undefined;
    }[], 1, undefined>, v.MaxLengthAction<{
        id: string;
        label: string;
        description?: string | undefined;
    }[], 50, undefined>]>;
    readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"failure", undefined>;
    readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly service: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly attemptMs: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
    readonly recoveryMs: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
    readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"weights", undefined>;
    readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly criteria: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        readonly weight: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 0, undefined>, v.MaxValueAction<number, 5, undefined>]>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        label: string;
        weight: number;
    }[], 1, undefined>, v.MaxLengthAction<{
        id: string;
        label: string;
        weight: number;
    }[], 50, undefined>]>;
    readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"matrix", undefined>;
    readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly weightsId: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly variants: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        readonly scores: v.SchemaWithPipe<readonly [v.ArraySchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 0, undefined>, v.MaxValueAction<number, 5, undefined>]>, undefined>, v.MinLengthAction<number[], 1, undefined>, v.MaxLengthAction<number[], 50, undefined>]>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        label: string;
        scores: number[];
    }[], 2, undefined>, v.MaxLengthAction<{
        id: string;
        label: string;
        scores: number[];
    }[], 50, undefined>]>;
    readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"batch", undefined>;
    readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly items: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        label: string;
    }[], 1, undefined>, v.MaxLengthAction<{
        id: string;
        label: string;
    }[], 50, undefined>]>;
    readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"api", undefined>;
    readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly endpoint: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly changes: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly before: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        readonly after: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        readonly clients: v.SchemaWithPipe<readonly [v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>, v.MaxLengthAction<string[], 50, undefined>]>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        before: string;
        after: string;
        clients: string[];
    }[], 1, undefined>, v.MaxLengthAction<{
        id: string;
        before: string;
        after: string;
        clients: string[];
    }[], 50, undefined>]>;
    readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"database", undefined>;
    readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly tables: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        readonly columns: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
            readonly name: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
            readonly type: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
            readonly primaryKey: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly references: v.ExactOptionalSchema<v.StrictObjectSchema<{
                readonly tableId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
                readonly column: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
            }, undefined>, undefined>;
        }, undefined>, undefined>, v.MinLengthAction<{
            name: string;
            type: string;
            primaryKey?: boolean | undefined;
            references?: {
                tableId: string;
                column: string;
            } | undefined;
        }[], 1, undefined>, v.MaxLengthAction<{
            name: string;
            type: string;
            primaryKey?: boolean | undefined;
            references?: {
                tableId: string;
                column: string;
            } | undefined;
        }[], 50, undefined>]>, undefined>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        label: string;
        columns?: {
            name: string;
            type: string;
            primaryKey?: boolean | undefined;
            references?: {
                tableId: string;
                column: string;
            } | undefined;
        }[] | undefined;
    }[], 2, undefined>, v.MaxLengthAction<{
        id: string;
        label: string;
        columns?: {
            name: string;
            type: string;
            primaryKey?: boolean | undefined;
            references?: {
                tableId: string;
                column: string;
            } | undefined;
        }[] | undefined;
    }[], 50, undefined>]>;
    readonly targetTableId: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>;
    readonly rows: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 0, undefined>, v.MaxValueAction<number, number, undefined>]>;
    readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"impact", undefined>;
    readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly nodes: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        readonly uses: v.SchemaWithPipe<readonly [v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>, v.MaxLengthAction<string[], 50, undefined>]>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        label: string;
        uses: string[];
    }[], 1, undefined>, v.MaxLengthAction<{
        id: string;
        label: string;
        uses: string[];
    }[], 50, undefined>]>;
    readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"impact-tests", undefined>;
    readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly ids: v.SchemaWithPipe<readonly [v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>, v.MinLengthAction<string[], 1, undefined>, v.MaxLengthAction<string[], 50, undefined>]>;
    readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"access", undefined>;
    readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly roles: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        label: string;
    }[], 1, undefined>, v.MaxLengthAction<{
        id: string;
        label: string;
    }[], 50, undefined>]>;
    readonly resources: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        label: string;
    }[], 1, undefined>, v.MaxLengthAction<{
        id: string;
        label: string;
    }[], 50, undefined>]>;
    readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"number", undefined>;
    readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
}, undefined>], undefined>;
/** Die Knoten oben im Baum, wie Inhalt und Vertrag des Rahmens sie lesen. */
export declare const composeNodesSchema: v.SchemaWithPipe<readonly [v.ArraySchema<v.VariantSchema<"kind", [v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"choice", undefined>;
    readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly options: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        readonly description: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        label: string;
        description?: string | undefined;
    }[], number, undefined>, v.MaxLengthAction<{
        id: string;
        label: string;
        description?: string | undefined;
    }[], number, undefined>]>;
    readonly recommendedId: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>;
    readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"ranking", undefined>;
    readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly items: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        readonly description: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        label: string;
        description?: string | undefined;
    }[], number, undefined>, v.MaxLengthAction<{
        id: string;
        label: string;
        description?: string | undefined;
    }[], number, undefined>]>;
    readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"slider", undefined>;
    readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly min: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>]>;
    readonly max: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>]>;
    readonly step: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>]>, v.MinValueAction<number, 1, undefined>]>, undefined>;
    readonly unit: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
    readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"compare", undefined>;
    readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly versions: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly label: v.GenericSchema<string>;
        readonly text: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, 20000, undefined>]>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        label: string;
        text: string;
    }[], 2, undefined>, v.MaxLengthAction<{
        id: string;
        label: string;
        text: string;
    }[], 2, undefined>]>;
    readonly recommendedId: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>;
    readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"text", undefined>;
    readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly singleLine: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
    readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"plan", undefined>;
    readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly items: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        readonly minutes: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 1440, undefined>]>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        label: string;
        minutes: number;
    }[], 1, undefined>, v.MaxLengthAction<{
        id: string;
        label: string;
        minutes: number;
    }[], 50, undefined>]>;
    readonly limit: v.ExactOptionalSchema<v.StrictObjectSchema<{
        readonly minutes: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 1440, undefined>]>;
        readonly leafId: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>, undefined>;
    }, undefined>, undefined>;
    readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"many", undefined>;
    readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly options: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        readonly description: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        label: string;
        description?: string | undefined;
    }[], 1, undefined>, v.MaxLengthAction<{
        id: string;
        label: string;
        description?: string | undefined;
    }[], 50, undefined>]>;
    readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"single", undefined>;
    readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly options: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        readonly description: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        label: string;
        description?: string | undefined;
    }[], 1, undefined>, v.MaxLengthAction<{
        id: string;
        label: string;
        description?: string | undefined;
    }[], 50, undefined>]>;
    readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"failure", undefined>;
    readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly service: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly attemptMs: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
    readonly recoveryMs: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
    readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"weights", undefined>;
    readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly criteria: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        readonly weight: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 0, undefined>, v.MaxValueAction<number, 5, undefined>]>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        label: string;
        weight: number;
    }[], 1, undefined>, v.MaxLengthAction<{
        id: string;
        label: string;
        weight: number;
    }[], 50, undefined>]>;
    readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"matrix", undefined>;
    readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly weightsId: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly variants: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        readonly scores: v.SchemaWithPipe<readonly [v.ArraySchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 0, undefined>, v.MaxValueAction<number, 5, undefined>]>, undefined>, v.MinLengthAction<number[], 1, undefined>, v.MaxLengthAction<number[], 50, undefined>]>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        label: string;
        scores: number[];
    }[], 2, undefined>, v.MaxLengthAction<{
        id: string;
        label: string;
        scores: number[];
    }[], 50, undefined>]>;
    readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"batch", undefined>;
    readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly items: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        label: string;
    }[], 1, undefined>, v.MaxLengthAction<{
        id: string;
        label: string;
    }[], 50, undefined>]>;
    readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"api", undefined>;
    readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly endpoint: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly changes: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly before: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        readonly after: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        readonly clients: v.SchemaWithPipe<readonly [v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>, v.MaxLengthAction<string[], 50, undefined>]>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        before: string;
        after: string;
        clients: string[];
    }[], 1, undefined>, v.MaxLengthAction<{
        id: string;
        before: string;
        after: string;
        clients: string[];
    }[], 50, undefined>]>;
    readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"database", undefined>;
    readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly tables: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        readonly columns: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
            readonly name: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
            readonly type: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
            readonly primaryKey: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly references: v.ExactOptionalSchema<v.StrictObjectSchema<{
                readonly tableId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
                readonly column: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
            }, undefined>, undefined>;
        }, undefined>, undefined>, v.MinLengthAction<{
            name: string;
            type: string;
            primaryKey?: boolean | undefined;
            references?: {
                tableId: string;
                column: string;
            } | undefined;
        }[], 1, undefined>, v.MaxLengthAction<{
            name: string;
            type: string;
            primaryKey?: boolean | undefined;
            references?: {
                tableId: string;
                column: string;
            } | undefined;
        }[], 50, undefined>]>, undefined>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        label: string;
        columns?: {
            name: string;
            type: string;
            primaryKey?: boolean | undefined;
            references?: {
                tableId: string;
                column: string;
            } | undefined;
        }[] | undefined;
    }[], 2, undefined>, v.MaxLengthAction<{
        id: string;
        label: string;
        columns?: {
            name: string;
            type: string;
            primaryKey?: boolean | undefined;
            references?: {
                tableId: string;
                column: string;
            } | undefined;
        }[] | undefined;
    }[], 50, undefined>]>;
    readonly targetTableId: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>;
    readonly rows: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 0, undefined>, v.MaxValueAction<number, number, undefined>]>;
    readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"impact", undefined>;
    readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly nodes: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        readonly uses: v.SchemaWithPipe<readonly [v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>, v.MaxLengthAction<string[], 50, undefined>]>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        label: string;
        uses: string[];
    }[], 1, undefined>, v.MaxLengthAction<{
        id: string;
        label: string;
        uses: string[];
    }[], 50, undefined>]>;
    readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"impact-tests", undefined>;
    readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly ids: v.SchemaWithPipe<readonly [v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>, v.MinLengthAction<string[], 1, undefined>, v.MaxLengthAction<string[], 50, undefined>]>;
    readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"access", undefined>;
    readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly roles: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        label: string;
    }[], 1, undefined>, v.MaxLengthAction<{
        id: string;
        label: string;
    }[], 50, undefined>]>;
    readonly resources: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        label: string;
    }[], 1, undefined>, v.MaxLengthAction<{
        id: string;
        label: string;
    }[], 50, undefined>]>;
    readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"number", undefined>;
    readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"steps", undefined>;
    readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly steps: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        readonly children: v.SchemaWithPipe<readonly [v.ArraySchema<v.VariantSchema<"kind", [v.StrictObjectSchema<{
            readonly kind: v.LiteralSchema<"choice", undefined>;
            readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
            readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
            readonly options: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
                readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
                readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
                readonly description: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
            }, undefined>, undefined>, v.MinLengthAction<{
                id: string;
                label: string;
                description?: string | undefined;
            }[], number, undefined>, v.MaxLengthAction<{
                id: string;
                label: string;
                description?: string | undefined;
            }[], number, undefined>]>;
            readonly recommendedId: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>;
            readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
        }, undefined>, v.StrictObjectSchema<{
            readonly kind: v.LiteralSchema<"ranking", undefined>;
            readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
            readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
            readonly items: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
                readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
                readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
                readonly description: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
            }, undefined>, undefined>, v.MinLengthAction<{
                id: string;
                label: string;
                description?: string | undefined;
            }[], number, undefined>, v.MaxLengthAction<{
                id: string;
                label: string;
                description?: string | undefined;
            }[], number, undefined>]>;
            readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
        }, undefined>, v.StrictObjectSchema<{
            readonly kind: v.LiteralSchema<"slider", undefined>;
            readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
            readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
            readonly min: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>]>;
            readonly max: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>]>;
            readonly step: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>]>, v.MinValueAction<number, 1, undefined>]>, undefined>;
            readonly unit: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
            readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
        }, undefined>, v.StrictObjectSchema<{
            readonly kind: v.LiteralSchema<"compare", undefined>;
            readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
            readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
            readonly versions: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
                readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
                readonly label: v.GenericSchema<string>;
                readonly text: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, 20000, undefined>]>;
            }, undefined>, undefined>, v.MinLengthAction<{
                id: string;
                label: string;
                text: string;
            }[], 2, undefined>, v.MaxLengthAction<{
                id: string;
                label: string;
                text: string;
            }[], 2, undefined>]>;
            readonly recommendedId: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>;
            readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
        }, undefined>, v.StrictObjectSchema<{
            readonly kind: v.LiteralSchema<"text", undefined>;
            readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
            readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
            readonly singleLine: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
        }, undefined>, v.StrictObjectSchema<{
            readonly kind: v.LiteralSchema<"plan", undefined>;
            readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
            readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
            readonly items: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
                readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
                readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
                readonly minutes: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 1440, undefined>]>;
            }, undefined>, undefined>, v.MinLengthAction<{
                id: string;
                label: string;
                minutes: number;
            }[], 1, undefined>, v.MaxLengthAction<{
                id: string;
                label: string;
                minutes: number;
            }[], 50, undefined>]>;
            readonly limit: v.ExactOptionalSchema<v.StrictObjectSchema<{
                readonly minutes: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 1440, undefined>]>;
                readonly leafId: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>, undefined>;
            }, undefined>, undefined>;
            readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
        }, undefined>, v.StrictObjectSchema<{
            readonly kind: v.LiteralSchema<"many", undefined>;
            readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
            readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
            readonly options: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
                readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
                readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
                readonly description: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
            }, undefined>, undefined>, v.MinLengthAction<{
                id: string;
                label: string;
                description?: string | undefined;
            }[], 1, undefined>, v.MaxLengthAction<{
                id: string;
                label: string;
                description?: string | undefined;
            }[], 50, undefined>]>;
            readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
        }, undefined>, v.StrictObjectSchema<{
            readonly kind: v.LiteralSchema<"single", undefined>;
            readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
            readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
            readonly options: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
                readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
                readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
                readonly description: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
            }, undefined>, undefined>, v.MinLengthAction<{
                id: string;
                label: string;
                description?: string | undefined;
            }[], 1, undefined>, v.MaxLengthAction<{
                id: string;
                label: string;
                description?: string | undefined;
            }[], 50, undefined>]>;
            readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
        }, undefined>, v.StrictObjectSchema<{
            readonly kind: v.LiteralSchema<"failure", undefined>;
            readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
            readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
            readonly service: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
            readonly attemptMs: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
            readonly recoveryMs: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
            readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
        }, undefined>, v.StrictObjectSchema<{
            readonly kind: v.LiteralSchema<"weights", undefined>;
            readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
            readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
            readonly criteria: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
                readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
                readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
                readonly weight: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 0, undefined>, v.MaxValueAction<number, 5, undefined>]>;
            }, undefined>, undefined>, v.MinLengthAction<{
                id: string;
                label: string;
                weight: number;
            }[], 1, undefined>, v.MaxLengthAction<{
                id: string;
                label: string;
                weight: number;
            }[], 50, undefined>]>;
            readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
        }, undefined>, v.StrictObjectSchema<{
            readonly kind: v.LiteralSchema<"matrix", undefined>;
            readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
            readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
            readonly weightsId: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
            readonly variants: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
                readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
                readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
                readonly scores: v.SchemaWithPipe<readonly [v.ArraySchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 0, undefined>, v.MaxValueAction<number, 5, undefined>]>, undefined>, v.MinLengthAction<number[], 1, undefined>, v.MaxLengthAction<number[], 50, undefined>]>;
            }, undefined>, undefined>, v.MinLengthAction<{
                id: string;
                label: string;
                scores: number[];
            }[], 2, undefined>, v.MaxLengthAction<{
                id: string;
                label: string;
                scores: number[];
            }[], 50, undefined>]>;
            readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
        }, undefined>, v.StrictObjectSchema<{
            readonly kind: v.LiteralSchema<"batch", undefined>;
            readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
            readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
            readonly items: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
                readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
                readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
            }, undefined>, undefined>, v.MinLengthAction<{
                id: string;
                label: string;
            }[], 1, undefined>, v.MaxLengthAction<{
                id: string;
                label: string;
            }[], 50, undefined>]>;
            readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
        }, undefined>, v.StrictObjectSchema<{
            readonly kind: v.LiteralSchema<"api", undefined>;
            readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
            readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
            readonly endpoint: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
            readonly changes: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
                readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
                readonly before: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
                readonly after: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
                readonly clients: v.SchemaWithPipe<readonly [v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>, v.MaxLengthAction<string[], 50, undefined>]>;
            }, undefined>, undefined>, v.MinLengthAction<{
                id: string;
                before: string;
                after: string;
                clients: string[];
            }[], 1, undefined>, v.MaxLengthAction<{
                id: string;
                before: string;
                after: string;
                clients: string[];
            }[], 50, undefined>]>;
            readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
        }, undefined>, v.StrictObjectSchema<{
            readonly kind: v.LiteralSchema<"database", undefined>;
            readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
            readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
            readonly tables: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
                readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
                readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
                readonly columns: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
                    readonly name: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
                    readonly type: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
                    readonly primaryKey: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
                    readonly references: v.ExactOptionalSchema<v.StrictObjectSchema<{
                        readonly tableId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
                        readonly column: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
                    }, undefined>, undefined>;
                }, undefined>, undefined>, v.MinLengthAction<{
                    name: string;
                    type: string;
                    primaryKey?: boolean | undefined;
                    references?: {
                        tableId: string;
                        column: string;
                    } | undefined;
                }[], 1, undefined>, v.MaxLengthAction<{
                    name: string;
                    type: string;
                    primaryKey?: boolean | undefined;
                    references?: {
                        tableId: string;
                        column: string;
                    } | undefined;
                }[], 50, undefined>]>, undefined>;
            }, undefined>, undefined>, v.MinLengthAction<{
                id: string;
                label: string;
                columns?: {
                    name: string;
                    type: string;
                    primaryKey?: boolean | undefined;
                    references?: {
                        tableId: string;
                        column: string;
                    } | undefined;
                }[] | undefined;
            }[], 2, undefined>, v.MaxLengthAction<{
                id: string;
                label: string;
                columns?: {
                    name: string;
                    type: string;
                    primaryKey?: boolean | undefined;
                    references?: {
                        tableId: string;
                        column: string;
                    } | undefined;
                }[] | undefined;
            }[], 50, undefined>]>;
            readonly targetTableId: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>;
            readonly rows: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 0, undefined>, v.MaxValueAction<number, number, undefined>]>;
            readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
        }, undefined>, v.StrictObjectSchema<{
            readonly kind: v.LiteralSchema<"impact", undefined>;
            readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
            readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
            readonly nodes: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
                readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
                readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
                readonly uses: v.SchemaWithPipe<readonly [v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>, v.MaxLengthAction<string[], 50, undefined>]>;
            }, undefined>, undefined>, v.MinLengthAction<{
                id: string;
                label: string;
                uses: string[];
            }[], 1, undefined>, v.MaxLengthAction<{
                id: string;
                label: string;
                uses: string[];
            }[], 50, undefined>]>;
            readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
        }, undefined>, v.StrictObjectSchema<{
            readonly kind: v.LiteralSchema<"impact-tests", undefined>;
            readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
            readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
            readonly ids: v.SchemaWithPipe<readonly [v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>, v.MinLengthAction<string[], 1, undefined>, v.MaxLengthAction<string[], 50, undefined>]>;
            readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
        }, undefined>, v.StrictObjectSchema<{
            readonly kind: v.LiteralSchema<"access", undefined>;
            readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
            readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
            readonly roles: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
                readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
                readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
            }, undefined>, undefined>, v.MinLengthAction<{
                id: string;
                label: string;
            }[], 1, undefined>, v.MaxLengthAction<{
                id: string;
                label: string;
            }[], 50, undefined>]>;
            readonly resources: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
                readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
                readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
            }, undefined>, undefined>, v.MinLengthAction<{
                id: string;
                label: string;
            }[], 1, undefined>, v.MaxLengthAction<{
                id: string;
                label: string;
            }[], 50, undefined>]>;
            readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
        }, undefined>, v.StrictObjectSchema<{
            readonly kind: v.LiteralSchema<"number", undefined>;
            readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
            readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
            readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
        }, undefined>], undefined>, undefined>, v.MinLengthAction<({
            kind: "choice";
            id: string;
            label: string;
            options: {
                id: string;
                label: string;
                description?: string | undefined;
            }[];
            recommendedId?: string | undefined;
            optional?: boolean | undefined;
        } | {
            kind: "ranking";
            id: string;
            label: string;
            items: {
                id: string;
                label: string;
                description?: string | undefined;
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "slider";
            id: string;
            label: string;
            min: number;
            max: number;
            step?: number | undefined;
            unit?: string | undefined;
            optional?: boolean | undefined;
        } | {
            kind: "compare";
            id: string;
            label: string;
            versions: {
                id: string;
                label: string;
                text: string;
            }[];
            recommendedId?: string | undefined;
            optional?: boolean | undefined;
        } | {
            kind: "text";
            id: string;
            label: string;
            singleLine?: boolean | undefined;
            optional?: boolean | undefined;
        } | {
            kind: "plan";
            id: string;
            label: string;
            items: {
                id: string;
                label: string;
                minutes: number;
            }[];
            limit?: {
                minutes: number;
                leafId?: string | undefined;
            } | undefined;
            optional?: boolean | undefined;
        } | {
            kind: "many";
            id: string;
            label: string;
            options: {
                id: string;
                label: string;
                description?: string | undefined;
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "single";
            id: string;
            label: string;
            options: {
                id: string;
                label: string;
                description?: string | undefined;
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "failure";
            id: string;
            label: string;
            service: string;
            attemptMs: number;
            recoveryMs: number;
            optional?: boolean | undefined;
        } | {
            kind: "weights";
            id: string;
            label: string;
            criteria: {
                id: string;
                label: string;
                weight: number;
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "matrix";
            id: string;
            label: string;
            weightsId: string;
            variants: {
                id: string;
                label: string;
                scores: number[];
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "batch";
            id: string;
            label: string;
            items: {
                id: string;
                label: string;
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "api";
            id: string;
            label: string;
            endpoint: string;
            changes: {
                id: string;
                before: string;
                after: string;
                clients: string[];
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "database";
            id: string;
            label: string;
            tables: {
                id: string;
                label: string;
                columns?: {
                    name: string;
                    type: string;
                    primaryKey?: boolean | undefined;
                    references?: {
                        tableId: string;
                        column: string;
                    } | undefined;
                }[] | undefined;
            }[];
            targetTableId?: string | undefined;
            rows: number;
            optional?: boolean | undefined;
        } | {
            kind: "impact";
            id: string;
            label: string;
            nodes: {
                id: string;
                label: string;
                uses: string[];
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "impact-tests";
            id: string;
            label: string;
            ids: string[];
            optional?: boolean | undefined;
        } | {
            kind: "access";
            id: string;
            label: string;
            roles: {
                id: string;
                label: string;
            }[];
            resources: {
                id: string;
                label: string;
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "number";
            id: string;
            label: string;
            optional?: boolean | undefined;
        })[], number, undefined>, v.MaxLengthAction<({
            kind: "choice";
            id: string;
            label: string;
            options: {
                id: string;
                label: string;
                description?: string | undefined;
            }[];
            recommendedId?: string | undefined;
            optional?: boolean | undefined;
        } | {
            kind: "ranking";
            id: string;
            label: string;
            items: {
                id: string;
                label: string;
                description?: string | undefined;
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "slider";
            id: string;
            label: string;
            min: number;
            max: number;
            step?: number | undefined;
            unit?: string | undefined;
            optional?: boolean | undefined;
        } | {
            kind: "compare";
            id: string;
            label: string;
            versions: {
                id: string;
                label: string;
                text: string;
            }[];
            recommendedId?: string | undefined;
            optional?: boolean | undefined;
        } | {
            kind: "text";
            id: string;
            label: string;
            singleLine?: boolean | undefined;
            optional?: boolean | undefined;
        } | {
            kind: "plan";
            id: string;
            label: string;
            items: {
                id: string;
                label: string;
                minutes: number;
            }[];
            limit?: {
                minutes: number;
                leafId?: string | undefined;
            } | undefined;
            optional?: boolean | undefined;
        } | {
            kind: "many";
            id: string;
            label: string;
            options: {
                id: string;
                label: string;
                description?: string | undefined;
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "single";
            id: string;
            label: string;
            options: {
                id: string;
                label: string;
                description?: string | undefined;
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "failure";
            id: string;
            label: string;
            service: string;
            attemptMs: number;
            recoveryMs: number;
            optional?: boolean | undefined;
        } | {
            kind: "weights";
            id: string;
            label: string;
            criteria: {
                id: string;
                label: string;
                weight: number;
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "matrix";
            id: string;
            label: string;
            weightsId: string;
            variants: {
                id: string;
                label: string;
                scores: number[];
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "batch";
            id: string;
            label: string;
            items: {
                id: string;
                label: string;
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "api";
            id: string;
            label: string;
            endpoint: string;
            changes: {
                id: string;
                before: string;
                after: string;
                clients: string[];
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "database";
            id: string;
            label: string;
            tables: {
                id: string;
                label: string;
                columns?: {
                    name: string;
                    type: string;
                    primaryKey?: boolean | undefined;
                    references?: {
                        tableId: string;
                        column: string;
                    } | undefined;
                }[] | undefined;
            }[];
            targetTableId?: string | undefined;
            rows: number;
            optional?: boolean | undefined;
        } | {
            kind: "impact";
            id: string;
            label: string;
            nodes: {
                id: string;
                label: string;
                uses: string[];
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "impact-tests";
            id: string;
            label: string;
            ids: string[];
            optional?: boolean | undefined;
        } | {
            kind: "access";
            id: string;
            label: string;
            roles: {
                id: string;
                label: string;
            }[];
            resources: {
                id: string;
                label: string;
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "number";
            id: string;
            label: string;
            optional?: boolean | undefined;
        })[], number, undefined>]>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        label: string;
        children: ({
            kind: "choice";
            id: string;
            label: string;
            options: {
                id: string;
                label: string;
                description?: string | undefined;
            }[];
            recommendedId?: string | undefined;
            optional?: boolean | undefined;
        } | {
            kind: "ranking";
            id: string;
            label: string;
            items: {
                id: string;
                label: string;
                description?: string | undefined;
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "slider";
            id: string;
            label: string;
            min: number;
            max: number;
            step?: number | undefined;
            unit?: string | undefined;
            optional?: boolean | undefined;
        } | {
            kind: "compare";
            id: string;
            label: string;
            versions: {
                id: string;
                label: string;
                text: string;
            }[];
            recommendedId?: string | undefined;
            optional?: boolean | undefined;
        } | {
            kind: "text";
            id: string;
            label: string;
            singleLine?: boolean | undefined;
            optional?: boolean | undefined;
        } | {
            kind: "plan";
            id: string;
            label: string;
            items: {
                id: string;
                label: string;
                minutes: number;
            }[];
            limit?: {
                minutes: number;
                leafId?: string | undefined;
            } | undefined;
            optional?: boolean | undefined;
        } | {
            kind: "many";
            id: string;
            label: string;
            options: {
                id: string;
                label: string;
                description?: string | undefined;
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "single";
            id: string;
            label: string;
            options: {
                id: string;
                label: string;
                description?: string | undefined;
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "failure";
            id: string;
            label: string;
            service: string;
            attemptMs: number;
            recoveryMs: number;
            optional?: boolean | undefined;
        } | {
            kind: "weights";
            id: string;
            label: string;
            criteria: {
                id: string;
                label: string;
                weight: number;
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "matrix";
            id: string;
            label: string;
            weightsId: string;
            variants: {
                id: string;
                label: string;
                scores: number[];
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "batch";
            id: string;
            label: string;
            items: {
                id: string;
                label: string;
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "api";
            id: string;
            label: string;
            endpoint: string;
            changes: {
                id: string;
                before: string;
                after: string;
                clients: string[];
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "database";
            id: string;
            label: string;
            tables: {
                id: string;
                label: string;
                columns?: {
                    name: string;
                    type: string;
                    primaryKey?: boolean | undefined;
                    references?: {
                        tableId: string;
                        column: string;
                    } | undefined;
                }[] | undefined;
            }[];
            targetTableId?: string | undefined;
            rows: number;
            optional?: boolean | undefined;
        } | {
            kind: "impact";
            id: string;
            label: string;
            nodes: {
                id: string;
                label: string;
                uses: string[];
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "impact-tests";
            id: string;
            label: string;
            ids: string[];
            optional?: boolean | undefined;
        } | {
            kind: "access";
            id: string;
            label: string;
            roles: {
                id: string;
                label: string;
            }[];
            resources: {
                id: string;
                label: string;
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "number";
            id: string;
            label: string;
            optional?: boolean | undefined;
        })[];
    }[], number, undefined>, v.MaxLengthAction<{
        id: string;
        label: string;
        children: ({
            kind: "choice";
            id: string;
            label: string;
            options: {
                id: string;
                label: string;
                description?: string | undefined;
            }[];
            recommendedId?: string | undefined;
            optional?: boolean | undefined;
        } | {
            kind: "ranking";
            id: string;
            label: string;
            items: {
                id: string;
                label: string;
                description?: string | undefined;
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "slider";
            id: string;
            label: string;
            min: number;
            max: number;
            step?: number | undefined;
            unit?: string | undefined;
            optional?: boolean | undefined;
        } | {
            kind: "compare";
            id: string;
            label: string;
            versions: {
                id: string;
                label: string;
                text: string;
            }[];
            recommendedId?: string | undefined;
            optional?: boolean | undefined;
        } | {
            kind: "text";
            id: string;
            label: string;
            singleLine?: boolean | undefined;
            optional?: boolean | undefined;
        } | {
            kind: "plan";
            id: string;
            label: string;
            items: {
                id: string;
                label: string;
                minutes: number;
            }[];
            limit?: {
                minutes: number;
                leafId?: string | undefined;
            } | undefined;
            optional?: boolean | undefined;
        } | {
            kind: "many";
            id: string;
            label: string;
            options: {
                id: string;
                label: string;
                description?: string | undefined;
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "single";
            id: string;
            label: string;
            options: {
                id: string;
                label: string;
                description?: string | undefined;
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "failure";
            id: string;
            label: string;
            service: string;
            attemptMs: number;
            recoveryMs: number;
            optional?: boolean | undefined;
        } | {
            kind: "weights";
            id: string;
            label: string;
            criteria: {
                id: string;
                label: string;
                weight: number;
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "matrix";
            id: string;
            label: string;
            weightsId: string;
            variants: {
                id: string;
                label: string;
                scores: number[];
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "batch";
            id: string;
            label: string;
            items: {
                id: string;
                label: string;
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "api";
            id: string;
            label: string;
            endpoint: string;
            changes: {
                id: string;
                before: string;
                after: string;
                clients: string[];
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "database";
            id: string;
            label: string;
            tables: {
                id: string;
                label: string;
                columns?: {
                    name: string;
                    type: string;
                    primaryKey?: boolean | undefined;
                    references?: {
                        tableId: string;
                        column: string;
                    } | undefined;
                }[] | undefined;
            }[];
            targetTableId?: string | undefined;
            rows: number;
            optional?: boolean | undefined;
        } | {
            kind: "impact";
            id: string;
            label: string;
            nodes: {
                id: string;
                label: string;
                uses: string[];
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "impact-tests";
            id: string;
            label: string;
            ids: string[];
            optional?: boolean | undefined;
        } | {
            kind: "access";
            id: string;
            label: string;
            roles: {
                id: string;
                label: string;
            }[];
            resources: {
                id: string;
                label: string;
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "number";
            id: string;
            label: string;
            optional?: boolean | undefined;
        })[];
    }[], number, undefined>]>;
}, undefined>, v.StrictObjectSchema<{
    readonly title: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>]>;
    readonly columns: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly key: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>]>;
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>]>;
        readonly unit: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>]>, undefined>;
        readonly kind: v.PicklistSchema<["text", "number"], undefined>;
    }, undefined>, undefined>, v.MinLengthAction<{
        key: string;
        label: string;
        unit?: string | undefined;
        kind: "number" | "text";
    }[], 1, undefined>, v.MaxLengthAction<{
        key: string;
        label: string;
        unit?: string | undefined;
        kind: "number" | "text";
    }[], number, undefined>]>;
    readonly rows: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly rowId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>]>;
        readonly cells: v.SchemaWithPipe<readonly [v.ArraySchema<v.NullableSchema<v.UnionSchema<[v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.CheckAction<number, undefined>]>, v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.MaxLengthAction<string, 2000, undefined>]>], undefined>, undefined>, undefined>, v.MaxLengthAction<(string | number | null)[], 24, undefined>]>;
        readonly evidence: v.OptionalSchema<v.StrictObjectSchema<{
            readonly line: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>]>, undefined>;
            readonly sourceId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>]>;
            readonly revision: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>]>, undefined>;
            readonly location: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>]>, undefined>;
            readonly excerpt: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>]>, undefined>;
        }, undefined>, undefined>;
    }, undefined>, undefined>, v.MaxLengthAction<{
        rowId: string;
        cells: (string | number | null)[];
        evidence?: {
            line?: number | undefined;
            sourceId: string;
            revision?: string | undefined;
            location?: string | undefined;
            excerpt?: string | undefined;
        } | undefined;
    }[], number, undefined>]>;
    readonly sources: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly path: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, 500, undefined>, v.RegexAction<string, undefined>, v.CheckAction<string, undefined>, v.BrandAction<string, "EntryPath">]>, undefined>;
        readonly sourceId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>]>;
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>]>;
        readonly revision: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>]>, undefined>;
    }, undefined>, undefined>, v.MaxLengthAction<{
        path?: (string & v.Brand<"EntryPath">) | undefined;
        sourceId: string;
        label: string;
        revision?: string | undefined;
    }[], number, undefined>]>;
    readonly chart: v.OptionalSchema<v.StrictObjectSchema<{
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>]>;
        readonly value: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>]>;
    }, undefined>, undefined>;
    readonly kind: v.LiteralSchema<"data", undefined>;
    readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
}, undefined>], undefined>, undefined>, v.MinLengthAction<({
    kind: "choice";
    id: string;
    label: string;
    options: {
        id: string;
        label: string;
        description?: string | undefined;
    }[];
    recommendedId?: string | undefined;
    optional?: boolean | undefined;
} | {
    kind: "ranking";
    id: string;
    label: string;
    items: {
        id: string;
        label: string;
        description?: string | undefined;
    }[];
    optional?: boolean | undefined;
} | {
    kind: "slider";
    id: string;
    label: string;
    min: number;
    max: number;
    step?: number | undefined;
    unit?: string | undefined;
    optional?: boolean | undefined;
} | {
    kind: "compare";
    id: string;
    label: string;
    versions: {
        id: string;
        label: string;
        text: string;
    }[];
    recommendedId?: string | undefined;
    optional?: boolean | undefined;
} | {
    kind: "text";
    id: string;
    label: string;
    singleLine?: boolean | undefined;
    optional?: boolean | undefined;
} | {
    kind: "plan";
    id: string;
    label: string;
    items: {
        id: string;
        label: string;
        minutes: number;
    }[];
    limit?: {
        minutes: number;
        leafId?: string | undefined;
    } | undefined;
    optional?: boolean | undefined;
} | {
    kind: "many";
    id: string;
    label: string;
    options: {
        id: string;
        label: string;
        description?: string | undefined;
    }[];
    optional?: boolean | undefined;
} | {
    kind: "single";
    id: string;
    label: string;
    options: {
        id: string;
        label: string;
        description?: string | undefined;
    }[];
    optional?: boolean | undefined;
} | {
    kind: "failure";
    id: string;
    label: string;
    service: string;
    attemptMs: number;
    recoveryMs: number;
    optional?: boolean | undefined;
} | {
    kind: "weights";
    id: string;
    label: string;
    criteria: {
        id: string;
        label: string;
        weight: number;
    }[];
    optional?: boolean | undefined;
} | {
    kind: "matrix";
    id: string;
    label: string;
    weightsId: string;
    variants: {
        id: string;
        label: string;
        scores: number[];
    }[];
    optional?: boolean | undefined;
} | {
    kind: "batch";
    id: string;
    label: string;
    items: {
        id: string;
        label: string;
    }[];
    optional?: boolean | undefined;
} | {
    kind: "api";
    id: string;
    label: string;
    endpoint: string;
    changes: {
        id: string;
        before: string;
        after: string;
        clients: string[];
    }[];
    optional?: boolean | undefined;
} | {
    kind: "database";
    id: string;
    label: string;
    tables: {
        id: string;
        label: string;
        columns?: {
            name: string;
            type: string;
            primaryKey?: boolean | undefined;
            references?: {
                tableId: string;
                column: string;
            } | undefined;
        }[] | undefined;
    }[];
    targetTableId?: string | undefined;
    rows: number;
    optional?: boolean | undefined;
} | {
    kind: "impact";
    id: string;
    label: string;
    nodes: {
        id: string;
        label: string;
        uses: string[];
    }[];
    optional?: boolean | undefined;
} | {
    kind: "impact-tests";
    id: string;
    label: string;
    ids: string[];
    optional?: boolean | undefined;
} | {
    kind: "access";
    id: string;
    label: string;
    roles: {
        id: string;
        label: string;
    }[];
    resources: {
        id: string;
        label: string;
    }[];
    optional?: boolean | undefined;
} | {
    kind: "number";
    id: string;
    label: string;
    optional?: boolean | undefined;
} | {
    kind: "steps";
    id: string;
    steps: {
        id: string;
        label: string;
        children: ({
            kind: "choice";
            id: string;
            label: string;
            options: {
                id: string;
                label: string;
                description?: string | undefined;
            }[];
            recommendedId?: string | undefined;
            optional?: boolean | undefined;
        } | {
            kind: "ranking";
            id: string;
            label: string;
            items: {
                id: string;
                label: string;
                description?: string | undefined;
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "slider";
            id: string;
            label: string;
            min: number;
            max: number;
            step?: number | undefined;
            unit?: string | undefined;
            optional?: boolean | undefined;
        } | {
            kind: "compare";
            id: string;
            label: string;
            versions: {
                id: string;
                label: string;
                text: string;
            }[];
            recommendedId?: string | undefined;
            optional?: boolean | undefined;
        } | {
            kind: "text";
            id: string;
            label: string;
            singleLine?: boolean | undefined;
            optional?: boolean | undefined;
        } | {
            kind: "plan";
            id: string;
            label: string;
            items: {
                id: string;
                label: string;
                minutes: number;
            }[];
            limit?: {
                minutes: number;
                leafId?: string | undefined;
            } | undefined;
            optional?: boolean | undefined;
        } | {
            kind: "many";
            id: string;
            label: string;
            options: {
                id: string;
                label: string;
                description?: string | undefined;
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "single";
            id: string;
            label: string;
            options: {
                id: string;
                label: string;
                description?: string | undefined;
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "failure";
            id: string;
            label: string;
            service: string;
            attemptMs: number;
            recoveryMs: number;
            optional?: boolean | undefined;
        } | {
            kind: "weights";
            id: string;
            label: string;
            criteria: {
                id: string;
                label: string;
                weight: number;
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "matrix";
            id: string;
            label: string;
            weightsId: string;
            variants: {
                id: string;
                label: string;
                scores: number[];
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "batch";
            id: string;
            label: string;
            items: {
                id: string;
                label: string;
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "api";
            id: string;
            label: string;
            endpoint: string;
            changes: {
                id: string;
                before: string;
                after: string;
                clients: string[];
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "database";
            id: string;
            label: string;
            tables: {
                id: string;
                label: string;
                columns?: {
                    name: string;
                    type: string;
                    primaryKey?: boolean | undefined;
                    references?: {
                        tableId: string;
                        column: string;
                    } | undefined;
                }[] | undefined;
            }[];
            targetTableId?: string | undefined;
            rows: number;
            optional?: boolean | undefined;
        } | {
            kind: "impact";
            id: string;
            label: string;
            nodes: {
                id: string;
                label: string;
                uses: string[];
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "impact-tests";
            id: string;
            label: string;
            ids: string[];
            optional?: boolean | undefined;
        } | {
            kind: "access";
            id: string;
            label: string;
            roles: {
                id: string;
                label: string;
            }[];
            resources: {
                id: string;
                label: string;
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "number";
            id: string;
            label: string;
            optional?: boolean | undefined;
        })[];
    }[];
} | {
    title: string;
    columns: {
        key: string;
        label: string;
        unit?: string | undefined;
        kind: "number" | "text";
    }[];
    rows: {
        rowId: string;
        cells: (string | number | null)[];
        evidence?: {
            line?: number | undefined;
            sourceId: string;
            revision?: string | undefined;
            location?: string | undefined;
            excerpt?: string | undefined;
        } | undefined;
    }[];
    sources: {
        path?: (string & v.Brand<"EntryPath">) | undefined;
        sourceId: string;
        label: string;
        revision?: string | undefined;
    }[];
    chart?: {
        label: string;
        value: string;
    } | undefined;
    kind: "data";
    id: string;
})[], number, undefined>, v.MaxLengthAction<({
    kind: "choice";
    id: string;
    label: string;
    options: {
        id: string;
        label: string;
        description?: string | undefined;
    }[];
    recommendedId?: string | undefined;
    optional?: boolean | undefined;
} | {
    kind: "ranking";
    id: string;
    label: string;
    items: {
        id: string;
        label: string;
        description?: string | undefined;
    }[];
    optional?: boolean | undefined;
} | {
    kind: "slider";
    id: string;
    label: string;
    min: number;
    max: number;
    step?: number | undefined;
    unit?: string | undefined;
    optional?: boolean | undefined;
} | {
    kind: "compare";
    id: string;
    label: string;
    versions: {
        id: string;
        label: string;
        text: string;
    }[];
    recommendedId?: string | undefined;
    optional?: boolean | undefined;
} | {
    kind: "text";
    id: string;
    label: string;
    singleLine?: boolean | undefined;
    optional?: boolean | undefined;
} | {
    kind: "plan";
    id: string;
    label: string;
    items: {
        id: string;
        label: string;
        minutes: number;
    }[];
    limit?: {
        minutes: number;
        leafId?: string | undefined;
    } | undefined;
    optional?: boolean | undefined;
} | {
    kind: "many";
    id: string;
    label: string;
    options: {
        id: string;
        label: string;
        description?: string | undefined;
    }[];
    optional?: boolean | undefined;
} | {
    kind: "single";
    id: string;
    label: string;
    options: {
        id: string;
        label: string;
        description?: string | undefined;
    }[];
    optional?: boolean | undefined;
} | {
    kind: "failure";
    id: string;
    label: string;
    service: string;
    attemptMs: number;
    recoveryMs: number;
    optional?: boolean | undefined;
} | {
    kind: "weights";
    id: string;
    label: string;
    criteria: {
        id: string;
        label: string;
        weight: number;
    }[];
    optional?: boolean | undefined;
} | {
    kind: "matrix";
    id: string;
    label: string;
    weightsId: string;
    variants: {
        id: string;
        label: string;
        scores: number[];
    }[];
    optional?: boolean | undefined;
} | {
    kind: "batch";
    id: string;
    label: string;
    items: {
        id: string;
        label: string;
    }[];
    optional?: boolean | undefined;
} | {
    kind: "api";
    id: string;
    label: string;
    endpoint: string;
    changes: {
        id: string;
        before: string;
        after: string;
        clients: string[];
    }[];
    optional?: boolean | undefined;
} | {
    kind: "database";
    id: string;
    label: string;
    tables: {
        id: string;
        label: string;
        columns?: {
            name: string;
            type: string;
            primaryKey?: boolean | undefined;
            references?: {
                tableId: string;
                column: string;
            } | undefined;
        }[] | undefined;
    }[];
    targetTableId?: string | undefined;
    rows: number;
    optional?: boolean | undefined;
} | {
    kind: "impact";
    id: string;
    label: string;
    nodes: {
        id: string;
        label: string;
        uses: string[];
    }[];
    optional?: boolean | undefined;
} | {
    kind: "impact-tests";
    id: string;
    label: string;
    ids: string[];
    optional?: boolean | undefined;
} | {
    kind: "access";
    id: string;
    label: string;
    roles: {
        id: string;
        label: string;
    }[];
    resources: {
        id: string;
        label: string;
    }[];
    optional?: boolean | undefined;
} | {
    kind: "number";
    id: string;
    label: string;
    optional?: boolean | undefined;
} | {
    kind: "steps";
    id: string;
    steps: {
        id: string;
        label: string;
        children: ({
            kind: "choice";
            id: string;
            label: string;
            options: {
                id: string;
                label: string;
                description?: string | undefined;
            }[];
            recommendedId?: string | undefined;
            optional?: boolean | undefined;
        } | {
            kind: "ranking";
            id: string;
            label: string;
            items: {
                id: string;
                label: string;
                description?: string | undefined;
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "slider";
            id: string;
            label: string;
            min: number;
            max: number;
            step?: number | undefined;
            unit?: string | undefined;
            optional?: boolean | undefined;
        } | {
            kind: "compare";
            id: string;
            label: string;
            versions: {
                id: string;
                label: string;
                text: string;
            }[];
            recommendedId?: string | undefined;
            optional?: boolean | undefined;
        } | {
            kind: "text";
            id: string;
            label: string;
            singleLine?: boolean | undefined;
            optional?: boolean | undefined;
        } | {
            kind: "plan";
            id: string;
            label: string;
            items: {
                id: string;
                label: string;
                minutes: number;
            }[];
            limit?: {
                minutes: number;
                leafId?: string | undefined;
            } | undefined;
            optional?: boolean | undefined;
        } | {
            kind: "many";
            id: string;
            label: string;
            options: {
                id: string;
                label: string;
                description?: string | undefined;
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "single";
            id: string;
            label: string;
            options: {
                id: string;
                label: string;
                description?: string | undefined;
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "failure";
            id: string;
            label: string;
            service: string;
            attemptMs: number;
            recoveryMs: number;
            optional?: boolean | undefined;
        } | {
            kind: "weights";
            id: string;
            label: string;
            criteria: {
                id: string;
                label: string;
                weight: number;
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "matrix";
            id: string;
            label: string;
            weightsId: string;
            variants: {
                id: string;
                label: string;
                scores: number[];
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "batch";
            id: string;
            label: string;
            items: {
                id: string;
                label: string;
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "api";
            id: string;
            label: string;
            endpoint: string;
            changes: {
                id: string;
                before: string;
                after: string;
                clients: string[];
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "database";
            id: string;
            label: string;
            tables: {
                id: string;
                label: string;
                columns?: {
                    name: string;
                    type: string;
                    primaryKey?: boolean | undefined;
                    references?: {
                        tableId: string;
                        column: string;
                    } | undefined;
                }[] | undefined;
            }[];
            targetTableId?: string | undefined;
            rows: number;
            optional?: boolean | undefined;
        } | {
            kind: "impact";
            id: string;
            label: string;
            nodes: {
                id: string;
                label: string;
                uses: string[];
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "impact-tests";
            id: string;
            label: string;
            ids: string[];
            optional?: boolean | undefined;
        } | {
            kind: "access";
            id: string;
            label: string;
            roles: {
                id: string;
                label: string;
            }[];
            resources: {
                id: string;
                label: string;
            }[];
            optional?: boolean | undefined;
        } | {
            kind: "number";
            id: string;
            label: string;
            optional?: boolean | undefined;
        })[];
    }[];
} | {
    title: string;
    columns: {
        key: string;
        label: string;
        unit?: string | undefined;
        kind: "number" | "text";
    }[];
    rows: {
        rowId: string;
        cells: (string | number | null)[];
        evidence?: {
            line?: number | undefined;
            sourceId: string;
            revision?: string | undefined;
            location?: string | undefined;
            excerpt?: string | undefined;
        } | undefined;
    }[];
    sources: {
        path?: (string & v.Brand<"EntryPath">) | undefined;
        sourceId: string;
        label: string;
        revision?: string | undefined;
    }[];
    chart?: {
        label: string;
        value: string;
    } | undefined;
    kind: "data";
    id: string;
})[], number, undefined>]>;
export type ComposeLeaf = v.InferOutput<typeof leafSchema>;
export type ComposeNode = v.InferOutput<typeof composeNodesSchema>[number];
/** Ein Wert im Entwurf und in der Antwort: Option, Reihenfolge oder Zahl. */
export type ComposeValue = string | number | string[];
export type ComposeValues = Record<string, ComposeValue>;
/** Die Werte eines Entwurfs, wie Vertrag und Checkpoint sie lesen; die Fachprüfung kommt mit dem Baum. */
export declare const composeValuesSchema: v.SchemaWithPipe<readonly [v.RecordSchema<v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>, v.UnionSchema<[v.StringSchema<undefined>, v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>]>, v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>], undefined>, undefined>, v.CheckAction<{
    [x: string]: string | number | string[];
}, undefined>]>;
/** Die Blätter in der Reihenfolge des Baums, auch die in Schritten; ein Datenknoten (Ticket 37) ist keins. */
export declare const leavesOf: (nodes: readonly ComposeNode[]) => ComposeLeaf[];
/** Ob ein Wert zu diesem Blatt passt: eine angebotene Option, eine volle Reihenfolge, eine Zahl auf dem Raster. */
export declare function valueFits(leaf: ComposeLeaf, value: unknown): boolean;
/**
 * Ob ein Wert als Entwurf passt (lokale Auswahl, Ticket 43): Text, Plan und Mehrfachauswahl nehmen auch Unfertiges an
 * (leerer Text, keine Aufgabe, keine Quelle), alle anderen Blätter dasselbe wie als Antwort.
 */
export declare function draftFits(leaf: ComposeLeaf, value: unknown): boolean;
/** Das Blatt zu einer ID; `undefined` ohne solches Blatt. */
export declare const leafOf: (nodes: readonly ComposeNode[], id: string) => ComposeLeaf | undefined;
/**
 * Was ein Rückweg mit dieser Antwort falsch macht: der Pfad des ersten fehlenden, unbekannten oder unpassenden
 * Werts relativ zu `base` (Feld der Antwort), sonst `undefined`.
 */
export declare function answerPathProblem(nodes: readonly ComposeNode[], payload: Readonly<Record<string, unknown>>, base: string): {
    path: string;
    rule: 'required' | 'unknown_field' | 'invalid_value' | 'too_many';
} | undefined;
/**
 * Die Antwort zu einem Entwurf: ein Wert je beantwortetem Blatt in der Reihenfolge des Baums; `undefined`, solange
 * ein Pflichtblatt fehlt oder ein Wert nicht passt. Eine Wiederholung der Prüfung im Rahmen und in der Oberfläche.
 */
export declare function composePayloadOf(nodes: readonly ComposeNode[], values: unknown): Record<string, ComposeValue> | undefined;
export {};
