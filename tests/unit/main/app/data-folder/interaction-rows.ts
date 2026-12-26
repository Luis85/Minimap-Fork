/**
 * Die Operationen der Interaktionsseiten in den Welten der Probe (agenten-zugriff/65), am echten Haupt-Teil: je Operation
 * ihre Angabe. Dateien der Umgebung lesen nur die Vorlagen; das Team legt sie unter `.minimap/templates` ab.
 */
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import { cleanTemplate } from '@src/shared/interactions/templates/clean'
import { TEMPLATE_SCOPES } from '@src/shared/interactions/templates/template'
import { SECRET_NAME } from '@tests/files/data-folder-world'
import type { OperationRow } from '@tests/files/data-folder-operations'
import type { ProbeEntry } from '@tests/files/data-folder-probe'
import { app, content, type Id } from '../../ipc/plugins/interactions/operations.testutil'
import { opened } from '../../../shared/interactions/interactions.testutil'

export type InteractionRun = ReturnType<ReturnType<typeof app>['run']>
/** Eine Eingabe zu einer Frage, die der Lauf eben gestellt hat. */
type Asked = (interactionId: string) => object

function teamTemplate() {
  const template = cleanTemplate(opened(), { origin: 'team', name: SECRET_NAME, version: 1 })
  if ('reason' in template) throw new Error(template.reason)
  return template
}

const byLibrary = (operation: Id, input: object): OperationRow => ({
  files: 'rule',
  probe: (): ProbeEntry => ({
    stored: { [`.minimap/templates/${SECRET_NAME}-v1.json`]: JSON.stringify(teamTemplate()) },
    callers: ['minimap-agent'],
    situations: ['inside', 'link'],
    async call({ environment, files }) {
      // Die Bibliothek liest die Vorlagen des Teams auch für andere Herkünfte und lässt sie dann weg.
      const read: unknown[] = []
      const watched = (port: EnvironmentFiles): EnvironmentFiles => ({
        ...port,
        readText: async (...args) => {
          const text = await port.readText(...args)
          read.push(text)
          return text
        },
        // Auch die Sicht eines Agenten liest unter den Augen des Tests.
        guarded: (closed) => watched(port.guarded!(closed))
      })
      return [
        await app({ root: environment, environmentFiles: watched(files) })
          .run()
          .answer(operation, input),
        read
      ]
    }
  })
})
const template = { id: `team.${SECRET_NAME}`, version: 1 }

export const INTERACTION_ROWS: Readonly<Record<string, OperationRow | { files: 'none'; asked: Asked }>> = {
  'interactions.capabilities': { files: 'none', input: {} },
  'interactions.create': { files: 'none', input: { requestKey: 'k1', content } },
  'interactions.update': {
    files: 'none',
    asked: (interactionId) => ({
      ...{ requestKey: 'u1', interactionId, baseVersion: 1 },
      content: { ...content, question: 'Wer?' }
    })
  },
  'interactions.wait': { files: 'none', asked: (interactionId) => ({ interactionId, afterSequence: 0 }) },
  'interactions.responses': { files: 'none', asked: (interactionId) => ({ interactionId, afterSequence: 0 }) },
  'interactions.state': { files: 'none', asked: (interactionId) => ({ interactionId }) },
  'interactions.list': { files: 'none', input: {} },
  'interactions.close': {
    files: 'none',
    asked: (interactionId) => ({ requestKey: 'c1', interactionId, revision: 1, reason: 'cancelled' })
  },
  'interactions.templates#template': byLibrary('interactions.templates', { kind: 'template' }),
  ...Object.fromEntries(
    TEMPLATE_SCOPES.map((scope) => [`interactions.templates#${scope}`, byLibrary('interactions.templates', { scope })])
  ),
  // Eigene Komponenten liegen in den App-Daten der Erweiterung, nicht in der Umgebung.
  'interactions.templates#component': { files: 'none', input: { kind: 'component' } },
  'interactions.template#template': byLibrary('interactions.template', template),
  'interactions.template#component': { files: 'none', input: { kind: 'component', id: 'gibt-es-nicht', version: 1 } },
  'interactions.create-from-template': byLibrary('interactions.create-from-template', {
    requestKey: 't1',
    ...template
  }),
  'interactions.docs': { files: 'none', input: {} },
  'interactions.define-component': {
    files: 'none',
    input: {
      ...{ requestKey: 'd1', action: 'save' },
      definition: {
        ...{ id: 'temperatur', version: 1, title: 'Temperatur' },
        fields: [{ id: 'wert', kind: 'number', label: 'Wert' }]
      }
    }
  }
}
