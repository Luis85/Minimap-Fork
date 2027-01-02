/** Gültige Bezüge für die Fensteroperationen zur Rückmeldung. In der Probe gibt es dafür keine Zustimmung. */
const ref = { id: 'b6f1256f-ac1c-40a4-b77e-3c3cf8faa5a2', revision: 1 }
const fields = {
  kind: 'problem',
  title: 'Rückmeldung',
  description: 'Beschreibung',
  steps: '',
  includeVersion: false,
  includeSystem: false
} as const
const token = '07dee6ea-351a-4bfc-aa61-6331631806e7'

export const feedbackExamples = {
  'feedback.list': {},
  'feedback.read': { id: ref.id },
  'feedback.save': { registration: 1, sequence: 1, edit: { fields } },
  'feedback.remove': { ref },
  'feedback.prepare-restart': { registration: 1 },
  'feedback.restart': { registration: 1, token },
  'feedback.preview': ref,
  'feedback.publish': { ...ref, token },
  'feedback.reconcile': ref
}
