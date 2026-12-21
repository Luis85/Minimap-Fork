// Erzeugt aus src/shared/ (scripts/lib/extension-api-types.mjs); nicht von Hand ändern.
/**
 * Kurztyp `adr`: eine Architekturentscheidung begründen (agent-driven-interactions/53, E11, komponenten.md „adr“).
 * Der Agent nennt den Betreff und mindestens zwei Varianten, jede mit ihrem Nachteil (`cost`). Der Nutzer wählt eine
 * Variante, begründet sie und nennt optional, wann sie erneut zu prüfen ist. Die Antwort ist genau
 * `{optionId, reason, revisit}`: die ID der gewählten Variante (nie ihre Stelle), die Begründung mit sichtbarem
 * Zeichen und unverändert, die Wiedervorlage als Text, leer, wenn der Nutzer keine nennt.
 *
 * Über `quick.mjs` hinaus (Ticket 53, „Binde den geprüften ADR-Entwurf an das aktuelle Modell“) darf der Inhalt
 * zwei optionale Angaben tragen, die nie in die Antwort gehen:
 * - `model`: das C4-Modell, auf das sich die Entscheidung stützt, als Frage `architecture` mit ihrer Fassung und dem
 *   Quellstand `revision` (Ticket 49, 51). Der Rahmen nennt diesen Modellstand; die Übernahme prüft ihn erneut.
 * - `document`: die ADR-Datei (`adr/*.md`), in die der Nutzer den Entwurf nach der Änderungsvorschau übernehmen darf
 *   (Ticket 38). Bis dahin bleibt der ADR ein Entwurf: Die Antwort schreibt nichts.
 *
 * Im App-Rahmen ist adr ein flacher Compose-Baum (`field-type.ts`): eine Einzelwahl mit dem Nachteil als
 * Beschreibung, darunter Begründung und Wiedervorlage. Die Beschriftungen sind 200 Zeichen lang wie jede Option im
 * Baum; quick.mjs erlaubt 2000.
 */
import * as v from 'valibot';
import type { QuickType } from './quick-type';
/** Die Felder der Antwort, zugleich die Blatt-IDs des Baums. */
export declare const ADR_FIELDS: {
    readonly optionId: "optionId";
    readonly reason: "reason";
    readonly revisit: "revisit";
};
/** Das Modell, auf das sich die Entscheidung stützt: Frage `architecture`, ihre Fassung und der Quellstand. */
declare const adrModelSchema: v.StrictObjectSchema<{
    readonly interactionId: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.BrandAction<string, "InteractionId">]>;
    readonly version: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 2147483647, undefined>]>;
    readonly revision: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
}, undefined>;
export type AdrModel = v.InferOutput<typeof adrModelSchema>;
declare const adrContent: v.StrictObjectSchema<{
    readonly type: v.LiteralSchema<"adr", undefined>;
    readonly subject: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly options: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        readonly cost: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        label: string;
        cost: string;
    }[], 2, undefined>, v.MaxLengthAction<{
        id: string;
        label: string;
        cost: string;
    }[], 50, undefined>]>;
    readonly model: v.ExactOptionalSchema<v.StrictObjectSchema<{
        readonly interactionId: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.BrandAction<string, "InteractionId">]>;
        readonly version: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 2147483647, undefined>]>;
        readonly revision: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
    }, undefined>, undefined>;
    readonly document: v.ExactOptionalSchema<v.StrictObjectSchema<{
        readonly path: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, 500, undefined>, v.RegexAction<string, undefined>, v.CheckAction<string, undefined>, v.BrandAction<string, "EntryPath">]>, v.CheckAction<string & v.Brand<"EntryPath">, undefined>]>;
    }, undefined>, undefined>;
}, undefined>;
export type AdrContent = v.InferOutput<typeof adrContent>;
/** Was der Rahmen neben dem Baum zeigt (Ticket 53): Modellstand und Ziel der Übernahme, wenn der Inhalt sie nennt. */
export interface AdrFrame {
    model?: AdrModel;
    document?: {
        path: string;
    };
}
export declare const adrFrameSchema: v.StrictObjectSchema<{
    readonly model: v.ExactOptionalSchema<v.StrictObjectSchema<{
        readonly interactionId: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.BrandAction<string, "InteractionId">]>;
        readonly version: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 2147483647, undefined>]>;
        readonly revision: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
    }, undefined>, undefined>;
    readonly document: v.ExactOptionalSchema<v.StrictObjectSchema<{
        readonly path: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, 500, undefined>]>;
    }, undefined>, undefined>;
}, undefined>;
/** Der geprüfte Inhalt einer Frage `adr`; `undefined` bei jedem anderen Inhalt. */
export declare function adrContentOf(content: unknown): AdrContent | undefined;
export declare const adrType: QuickType<'adr', AdrContent>;
export {};
