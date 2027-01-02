import type * as v from 'valibot'
/** Objekte flach und ohne Herkunft (Interface, Schnittmenge), damit nur der Aufbau zählt. */
type Plain<T> = T extends Uint8Array ? T : T extends object ? { [K in keyof T]: Plain<T[K]> } : T

/** Genau gleich, nicht nur zuweisbar: Auch ein optionales Feld, das einer Seite fehlt, zählt. */
type Same<A, B> = (<G>() => G extends Plain<A> ? 1 : 2) extends <G>() => G extends Plain<B> ? 1 : 2 ? true : false

/** Ein Objekt, aber keine Liste und keine Bytes: Nur bei ihm lohnt der Blick in die Felder. */
type Fields<T> = T extends Uint8Array | readonly unknown[] ? never : T extends object ? T : never

/**
 * Die Felder, in denen sich Schema und Typ unterscheiden, als Pfad (`exit.code`),
 * bis zur Tiefe drei. Wo kein Feld zu nennen ist (Liste, Vereinigung), `(Wert)`.
 */
type Mismatch<A, B, Depth extends unknown[] = []> = [Fields<A>] extends [never]
  ? '(Wert)'
  : [Fields<B>] extends [never]
    ? '(Wert)'
    : {
        [K in keyof A | keyof B]-?: K extends keyof A
          ? K extends keyof B
            ? Same<A[K], B[K]> extends true
              ? never
              : Depth['length'] extends 3
                ? K & string
                : FieldPath<K & string, Mismatch<A[K], B[K], [...Depth, unknown]>>
            : K & string
          : K & string
      }[keyof A | keyof B]

/** `feld.unterfeld`, oder nur `feld`, wenn darunter nichts zu nennen ist. */
type FieldPath<K extends string, Below extends string> = Below extends '(Wert)' ? K : `${K}.${Below}`

/** Was der Übersetzer meldet, wenn Schema und Typ auseinandergehen: die Felder, nicht nur „passt nicht“. */
type Mismatched<Path extends string> = {
  readonly 'Schema und Typ unterscheiden sich in': [Path] extends [never] ? '(Wert)' : Path
}

/**
 * Ein Schema für einen Typ, der schon in `src/shared` steht. Der Übersetzer
 * prüft, dass es genau diesen Typ beschreibt, kein Feld mehr und keins weniger:
 * `schemaOf<Session>()(v.object({ … }))`. Weicht es ab, nennt die Meldung die
 * Felder: `Property '"Schema und Typ unterscheiden sich in"' is missing … "exit.code"`.
 */
export function schemaOf<T>() {
  return <S extends v.GenericSchema>(
    schema: S & (Same<v.InferOutput<S>, T> extends true ? unknown : Mismatched<Mismatch<v.InferOutput<S>, T>>)
  ): S => schema
}
