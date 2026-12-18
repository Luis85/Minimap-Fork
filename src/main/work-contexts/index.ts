export { createWorkContexts, type WorkContexts } from './work-contexts'
// Versand nativer Aufträge: Grundkontext (58) und Wissensquellen (63) verkettet; Empfänger aus der Bindung.
export { chainGates, recipientOf, withoutContext, type ContextGate } from './sessions'
export type { FactChange, ObservedSession } from './events'
