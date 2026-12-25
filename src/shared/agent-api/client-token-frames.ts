/**
 * Der Rahmen `token` der lokalen Tür (agenten-zugriff/35, ADR 0059): was `minimap token` verlangt und was der Kern
 * antwortet. Er gehört zu den eigenen Rahmen (`door-frames.ts`), ist keine Operation und nennt weder Tokens noch Ordner
 * eines Aufrufers. Rein: kein Node, kein Electron.
 *
 * - `create`: ein Client-Token für einen Ordner, dazu die Stufe bis zum Ende des Kerns.
 * - `list`: alle Client-Tokens, über alle Ordner, nur gekürzt.
 * - `revoke`, `grant`: `client` ist die Kennung aus `list`, nie das Token: Es stünde sonst in der Prozessliste.
 *
 * `control` liest das Schema, damit der Kern es mit einem eigenen Grund ablehnt (`level-too-high`, E85).
 */
import * as v from 'valibot'
import { ACCESS_LEVELS } from './access'
import { clientIdSchema } from './caller'
import { clientTokenNameSchema } from './caller-tokens'

/** Ein Ordner in einem Rahmen oder an der Kommandozeile. */
export const tokenFolderSchema = v.pipe(v.string(), v.nonEmpty(), v.maxLength(4_096))

/**
 * Die Stufen, die ein Befehl nennen kann: `see` erteilt er, `control` lehnen CLI und Kern mit eigenem Grund ab. `view`
 * gibt es nur im Fenster (E13, E85).
 */
export const tokenLevelSchema = v.picklist(['see', 'control'])
export type TokenLevel = v.InferOutput<typeof tokenLevelSchema>

const level = v.optional(tokenLevelSchema)

export const tokenCommandSchema = v.union([
  v.strictObject({ create: v.strictObject({ name: clientTokenNameSchema, folder: tokenFolderSchema, level }) }),
  v.strictObject({ list: v.strictObject({}) }),
  v.strictObject({ revoke: v.strictObject({ client: clientIdSchema }) }),
  v.strictObject({ grant: v.strictObject({ client: clientIdSchema, level }) })
])
export type TokenCommand = v.InferOutput<typeof tokenCommandSchema>

const row = {
  client: clientIdSchema,
  name: v.string(),
  folder: v.string(),
  /** Vorsilbe und vier Zeichen (`shortToken`). */
  hint: v.string(),
  /** Die Stufe, die gerade gilt; `off`: keine. */
  level: v.picklist(ACCESS_LEVELS)
}
/** Der Schalter `mcpServerMinimap`: Aus geht die Verwaltung trotzdem, die Aufrufe des Clients nicht (E260). */
const server = v.picklist(['on', 'off'])

const tokenRowSchema = v.object(row)
/** Ein Client-Token, wie `minimap token` es zeigt. */
export type TokenRow = v.InferOutput<typeof tokenRowSchema>

/** Die Antwort auf `list`. */
export const tokenListSchema = v.object({ tokens: v.array(tokenRowSchema), server })
/** Die Antwort auf `revoke` und `grant`: der Eintrag danach. */
export const tokenEntrySchema = v.object({ ...row, server })
/** Die Antwort auf `create`: Nur hier steht das ganze Token. */
export const createdTokenSchema = v.object({ ...row, server, token: v.string() })

/** Was eine gelungene Antwort trägt; eine Ablehnung ist ein `TokenRefusal` (`own-commands.ts`). */
export type TokenReply = v.InferOutput<typeof tokenListSchema | typeof tokenEntrySchema | typeof createdTokenSchema>
