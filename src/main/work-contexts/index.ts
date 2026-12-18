export { createWorkContexts, type WorkContexts } from './work-contexts'
// Versand nativer Aufträge: Grundkontext (58) und Wissensquellen (63) verkettet; Empfänger aus der Bindung.
export { chainGates, recipientOf, withoutContext, type ContextGate } from './sessions'
// Export der Austauschfassung (67): Dateien der Arbeitskopien über den Port `environmentFiles`.
export type { ExchangeFiles } from './exchange'
