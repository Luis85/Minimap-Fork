/**
 * Das eine Format für Definitionen von Einstellungen (app-rahmen/117, E10, E82): reine Daten, die Fenster, CLI, MCP und
 * ein Manifest gleich lesen. Aus der Definition entstehen Typ (`DefinedValue`) und Schema (`./schema.ts`) des Werts,
 * nicht umgekehrt. Noch steht hier kein Schlüssel aus `src/shared/settings.ts`; sie ziehen ab app-rahmen/120 um.
 *
 * Titel, Suchwörter und Beschreibung sind Schlüssel eines Textes: im Kern einer aus `src/shared/i18n/` (das prüft
 * `defineSettings` in `./core.ts` im Typ), in einem Manifest einer aus dem eigenen Katalog.
 *
 * Eine neue Definition: ein Eintrag in `./core.ts` (`docs/howto/gespeicherte-einstellung.md`).
 */
import type { DefinitionKey } from './key'

/** Ein Wert, wie er in JSON steht. */
type Plain = string | number | boolean | null | readonly Plain[] | { readonly [key: string]: Plain }

/** Eine Bedingung als Daten: Die Einstellung `key` hat den Wert `equals`. */
interface Condition {
  readonly key: DefinitionKey
  readonly equals: string | number | boolean | null
}

interface Shared {
  /** `null` ist ein gültiger Wert und heißt: nichts gewählt. */
  readonly nullable?: true
}

interface ToggleSpec extends Shared {
  readonly kind: 'toggle'
}

/** `text` ist eine Zeile, `multiline` darf Zeilenumbrüche haben. `pattern` ist ein regulärer Ausdruck als Text. */
export interface TextSpec extends Shared {
  readonly kind: 'text' | 'multiline'
  readonly minLength?: number
  readonly maxLength?: number
  readonly pattern?: string
}

export interface NumberSpec extends Shared {
  readonly kind: 'number'
  readonly min?: number
  readonly max?: number
  readonly integer?: true
}

/** Ein Regler hat immer beide Grenzen; `step` ist nur die Schrittweite der Anzeige und prüft nichts. */
export interface SliderSpec extends Shared {
  readonly kind: 'slider'
  readonly min: number
  readonly max: number
  readonly step?: number
  readonly integer?: true
}

/** Ohne `title` steht der Wert selbst da, etwa ein Produktname. */
interface ChoiceOption {
  readonly value: string
  readonly title?: string
}

/** `other` lässt neben den Worten der Auswahl weitere Werte zu, etwa Bereiche installierter Erweiterungen. */
export interface ChoiceSpec extends Shared {
  readonly kind: 'choice'
  readonly options: readonly [ChoiceOption, ...ChoiceOption[]]
  readonly other?: SettingSpec
}

/** Ein Pfad als Text; ob es ihn gibt, prüft, wer ihn benutzt. */
interface PathSpec extends Shared {
  readonly kind: 'file' | 'folder'
}

/** Eine Farbe als `#rrggbb`. */
interface ColorSpec extends Shared {
  readonly kind: 'color'
}

/** Ein Feld einer Gruppe oder Unterseite. `optional`: Es darf im Wert fehlen. */
type SettingField = SettingSpec & { readonly title: string; readonly optional?: true }

/** Mehrere Felder, die zusammen ein Wert sind: `group` in der Seite, `page` auf einer eigenen Unterseite. */
export interface GroupSpec extends Shared {
  readonly kind: 'group' | 'page'
  readonly fields: Readonly<Record<string, SettingField>>
}

/** Eine Liste von Werten; mit `keys` hat jeder Eintrag einen Namen, und der Wert ist ein Objekt. */
export interface ListSpec extends Shared {
  readonly kind: 'list'
  readonly item: SettingSpec
  readonly keys?: { readonly maxLength?: number; readonly pattern?: string }
  readonly minItems?: number
  readonly maxItems?: number
  /** Zahlen stehen streng aufsteigend, etwa Schwellen. */
  readonly ascending?: true
}

/** Art und Grenzen eines Werts, auch verschachtelt in Gruppen und Listen. */
export type SettingSpec =
  | ToggleSpec
  | TextSpec
  | NumberSpec
  | SliderSpec
  | ChoiceSpec
  | PathSpec
  | ColorSpec
  | GroupSpec
  | ListSpec

/**
 * Ein Geheimnis liegt im Schlüsselbund (app-rahmen/123), nie in einer Datei; darum hat es keine Vorgabe. Die Datei im
 * Profil hält nur den Verweis (`./secret.ts`); im Projektordner steht auch der nie.
 */
interface SecretSpec {
  readonly kind: 'secret'
}

interface Described {
  readonly title: string
  /** Ein Text mit Suchwörtern. */
  readonly keywords?: string
  /** Nur für `settings.describe` und die Suche; das Fenster zeigt keine Hinweissätze. */
  readonly description?: string
  /** Die Zeile erscheint nur unter dieser Bedingung. */
  readonly visible?: { readonly when: Condition }
  /** Die Zeile lässt sich unter dieser Bedingung nicht ändern. */
  readonly locked?: { readonly when: Condition }
}

/** Der Wert liegt im Profil: für alle Ordner, oder mit `local` je Ordner und nie geteilt (E135). */
type InProfile = { readonly scope: 'app'; readonly local?: never } | { readonly scope: 'folder'; readonly local: true }

/** Der Wert liegt im Projektordner und ist mit dem Team geteilt. */
interface InProject {
  readonly scope: 'folder'
  readonly local?: never
}

interface WithoutRights {
  readonly rights?: never
  readonly strictest?: never
}

/** Trägt Rechte (E88, E132): `strictest` gilt statt der Vorgabe, wenn der gespeicherte Wert unlesbar ist (E133). */
interface WithRights {
  readonly rights: true
  readonly strictest: Plain
}

/** Geltung und Rechte: Im Projektordner liegt nie ein Wert, der Rechte trägt. */
type Placed = (InProfile & (WithoutRights | WithRights)) | (InProject & WithoutRights)

export type SettingDefinition = Described &
  (
    | (SettingSpec & Placed & { readonly default: Plain })
    | (SecretSpec & InProfile & WithoutRights & { readonly default?: never })
  )

export type SettingDefinitions = Readonly<Record<DefinitionKey, SettingDefinition>>

type OptionalFields<F> = { [K in keyof F]: F[K] extends { optional: true } ? K : never }[keyof F]

type GroupValue<F> = { readonly [K in Exclude<keyof F, OptionalFields<F>>]: DefinedValue<F[K]> } & {
  readonly [K in OptionalFields<F>]?: DefinedValue<F[K]>
}

type PlainValue<S> = S extends { kind: 'toggle' }
  ? boolean
  : S extends { kind: 'number' | 'slider' }
    ? number
    : S extends { kind: 'text' | 'multiline' | 'file' | 'folder' | 'color' | 'secret' }
      ? string
      : S extends { kind: 'choice'; options: readonly { value: infer V }[] }
        ? V | (S extends { other: infer O } ? DefinedValue<O> : never)
        : S extends { kind: 'group' | 'page'; fields: infer F }
          ? GroupValue<F>
          : S extends { kind: 'list'; item: infer I }
            ? S extends { keys: object }
              ? Readonly<Record<string, DefinedValue<I>>>
              : readonly DefinedValue<I>[]
            : never

/** Der Typ des Werts, abgeleitet aus der Definition; bei `secret` der geschriebene Wert, gelesen wird er nie. */
export type DefinedValue<S> = S extends { nullable: true } ? PlainValue<S> | null : PlainValue<S>

type TextField = 'title' | 'keywords' | 'description'

/** Aus den Formen von `S` die zur Art von `X`; was keine Art hat, bleibt. */
type OfKind<S, X> = S extends { kind: infer K } ? (X extends { kind: K } ? S : never) : S

type Item<S> = S extends readonly (infer E)[] ? E : never

/**
 * Die Daten `X` in der Form `S`, in jeder Tiefe: Eine Funktion und ein Feld, das die Art an dieser Stelle nicht kennt
 * (Rechte an einem Feld einer Gruppe, `max` an einem Schalter), werden `never` und passen damit nie; ein Text ist aus `T`.
 */
type Data<X, S, T> = X extends (...args: never[]) => unknown
  ? never
  : X extends readonly unknown[]
    ? { [K in keyof X]: Data<X[K], Item<S>, T> }
    : X extends object
      ? DataFields<X, OfKind<S, X>, T>
      : X

/** Ein Text ist nur, was auch in der Form einer ist: Ein Feld in `fields` darf `title` heißen. */
type DataFields<X, S, T> = {
  [K in keyof X]: K extends keyof S
    ? [K, NonNullable<S[K]>] extends [TextField, string]
      ? T
      : Data<X[K], NonNullable<S[K]>, T>
    : never
}

/** Was `SettingDefinition` allein nicht sagt: keine Funktion, nur Felder der Art, Vorgabe und strengster Wert von der Art. */
export type CheckedDefinition<D, T extends string> = {
  [K in keyof D]: K extends 'default' | 'strictest'
    ? DefinedValue<D>
    : DataFields<D, OfKind<SettingDefinition, D>, T>[K]
}

/** Die drei Ablagen: im Profil für alle Ordner, im Profil je Ordner, im Projektordner. */
type SettingStorage = 'app' | 'local' | 'project'

/**
 * Die eine Ablage einer Definition. Was Rechte trägt und der Verweis eines Geheimnisses liegen auch dann im Profil, wenn
 * fremde Daten am Typ vorbei anderes sagen.
 */
export function storageOf({
  scope,
  local,
  rights,
  kind
}: Pick<SettingDefinition, 'scope' | 'local' | 'rights'> & {
  readonly kind?: SettingDefinition['kind']
}): SettingStorage {
  if (scope === 'app') return 'app'
  return local || rights || kind === 'secret' ? 'local' : 'project'
}
