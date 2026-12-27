import type * as v from 'valibot'
import type { AbsolutePath } from '../../shared/brands'
import type { TrustedHashes, TrustOwner } from '../../shared/extension-api/trust'
import type { extensionTarget } from '../../shared/extension-tools/tools'

/** Der Entwicklungsordner, wenn es einen gibt; einen Modus gibt es seit erweiterungen/32 nicht mehr. */
export interface DevelopmentState {
  readonly folder?: AbsolutePath
}
export interface StoredGrant {
  environment: AbsolutePath
  target: v.InferOutput<typeof extensionTarget>
}
type Saved = { saved: true } | { reason: 'failed' }
export interface ExtensionProfile {
  /** Die vertrauten Hashes einer Umgebung oder der Nutzerdaten; `undefined` ohne Vertrauen oder wenn nichts lesbar ist. */
  trusted(owner: TrustOwner): TrustedHashes | undefined
  saveTrust(owner: TrustOwner, hashes: TrustedHashes | undefined): Saved
  development(): DevelopmentState
  saveDevelopment(value: DevelopmentState): Saved
  /** Was erteilt ist; aus einer unlesbaren Datei nichts. */
  grants(): Record<string, StoredGrant>
  /** Ob das Register der Erteilungen unlesbar oder ungültig ist (E136, app-rahmen/143). */
  grantsUnreadable(): boolean
  grant(key: string, value: StoredGrant): Saved
  settings(id: string): Record<string, unknown>
  setSetting(id: string, key: string, value: boolean | number | string): Saved
  loadData(id: string): { data: Record<string, unknown> } | { reason: 'unreadable' }
  saveData(id: string, data: Record<string, unknown>): Saved
}
