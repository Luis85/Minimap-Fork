/**
 * Das Blatt „Text“ im Compose-Baum (agent-driven-interactions/43): ein freier Text des Nutzers, etwa Auftrag,
 * Grenzen und Abnahme von `scope`. Als Entwurf passt jeder Text bis zur Höchstlänge, auch ein leerer; als Antwort
 * braucht ein Pflichtblatt ein sichtbares Zeichen. Die Antwort trägt den Text ohne Leerraum am Rand.
 *
 * Ohne Import aus `compose-tree.ts` (kein Kreis): Die Form bekommt das ID-Schema des Baums übergeben.
 */
import * as v from 'valibot'
import { filledText } from '../ids'

/** So lang ist ein Text höchstens, in Zeichen. */
export const TEXT_MAX = 2_000

/** Die Form des Blatts mit dem ID-Schema des Baums. */
export const textLeafSchema = <T extends v.GenericSchema<string, string>>(id: T) =>
  v.strictObject({
    kind: v.literal('text'),
    id,
    label: filledText(200),
    optional: v.exactOptional(v.boolean())
  })

/** Ob ein Wert als Entwurf passt: ein Text bis zur Höchstlänge, auch leer. */
export const textDraftFits = (value: unknown): boolean => typeof value === 'string' && value.length <= TEXT_MAX

/** Ob ein Wert als Antwort passt: ein Text bis zur Höchstlänge, beim Pflichtblatt mit sichtbarem Zeichen. */
export const textFits = (leaf: { optional?: boolean }, value: unknown): boolean =>
  textDraftFits(value) && (leaf.optional === true || /\S/.test(String(value)))
