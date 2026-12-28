/**
 * Vertrag des Projekt-Kits (geteilte-domaene/11, ADR 0055): Zustand, Diff, Schreiben und Entfernen von
 * `.minimap/kit.mjs` in der Umgebung des Fensters. Alle vier sind Operationen des Katalogs und gehen durch das Tor.
 */
import {
  projectKitPreview,
  projectKitRemove,
  projectKitStatus,
  projectKitWrite
} from '../agent-api/operations/set-up-the-project-kit'
import { operationRequest } from './operation-request'

export const projectKit = {
  /** Was im Projekt liegt. */
  status: operationRequest(projectKitStatus),
  /** Der Diff vor dem Klick, mit dem Stand, gegen den er gerechnet ist. */
  preview: operationRequest(projectKitPreview),
  /** „Einrichten“, „Aktualisieren“ oder „Ersetzen“ nach dem Diff. */
  write: operationRequest(projectKitWrite),
  /** „Entfernen“ nach dem Diff. */
  remove: operationRequest(projectKitRemove)
}
