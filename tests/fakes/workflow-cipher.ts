import type { WorkflowCipher } from '@src/main/ports/workflow-cipher'

const MARK = 'verschlüsselt:'

/** Verschlüsselt nur zum Schein: Der Wert steht danach nicht mehr lesbar da. */
export const fakeWorkflowCipher = (): WorkflowCipher => ({
  seal: async (value) => ({ value: MARK + Buffer.from(value).toString('base64') }),
  open: async (text) =>
    text.startsWith(MARK)
      ? { value: Buffer.from(text.slice(MARK.length), 'base64').toString() }
      : { reason: 'unavailable' }
})
