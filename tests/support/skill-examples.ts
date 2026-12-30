/** Je Operation, die einen Workflow als Skill schreibt (workflow-board/87), eine gültige Eingabe zu `id` und `version`. */
export const skillExamples = ({ id, version }: { id: string; version: string }) => {
  const command = { id, version, replace: false, targets: [{ target: 'agents', token: 'c0ffee' }] } as const
  return {
    'workflows.skill-write': command,
    'workflows.skill-rename': command,
    'workflows.skill-remove': { id, replace: false, targets: [{ target: 'agents', folder: 'review', token: 'c0ffee' }] }
  } as const satisfies Record<string, object>
}
