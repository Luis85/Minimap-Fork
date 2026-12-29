/** Gültige Bezüge für die drei Wege der Rückmeldung. In der Probe gibt es dafür keine Zustimmung. */
const ref = { id: 'b6f1256f-ac1c-40a4-b77e-3c3cf8faa5a2', revision: 1 }
export const feedbackExamples = {
  'feedback.preview': ref,
  'feedback.publish': { ...ref, token: '07dee6ea-351a-4bfc-aa61-6331631806e7' },
  'feedback.reconcile': ref
}
