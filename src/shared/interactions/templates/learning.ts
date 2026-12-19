/**
 * Die Vorlagen für Lernen und Prüfen (E2, E3): das Quiz „Agentenwissen“ und der interaktive Bericht. Beide sind
 * informativ und erhöhen keinen Zähler offener Entscheidungen. Hier stehen nur geprüfte Beispieldaten; Lernmodus
 * und Selbsttest baut 28, Befunde und Belege 30. Bis dahin setzt der Controller die Zwecke `quiz` und `report`
 * nicht um, eine Anlage aus diesen Vorlagen ist `unsupported` (die Suche nennt das als `available: false`).
 *
 * Das Quiz trägt sein Modell aus 27 (`quiz`, geprüft mit `checkQuiz` aus 12); der Compose-Baum zeigt dieselben
 * Aufgaben mit denselben IDs. Wie die Aufgaben endgültig dargestellt werden, legt 28 fest (Q92).
 */
import type { InteractionTemplate } from './template'

const quiz: InteractionTemplate = {
  id: 'quiz',
  version: 1,
  origin: 'app',
  goal: 'quiz',
  title: 'Knowledge quiz',
  useCase: 'Practice or self-test with known answers; scored locally, shared only if the user releases it.',
  keywords: ['quiz', 'learn', 'practice', 'test', 'exercise', 'onboarding', 'lern', 'ubung', 'uben', 'selbsttest'],
  mode: 'informational',
  content: {
    type: 'compose',
    title: 'Agent knowledge',
    children: [
      {
        kind: 'choice',
        id: 'cursor',
        label: 'Which cursor resumes waiting after a timeout?',
        options: [
          { id: 'same', label: 'The same cursor as before' },
          { id: 'next', label: 'The cursor plus one' }
        ]
      },
      {
        kind: 'choice',
        id: 'read',
        label: 'Does reading an event confirm its delivery?',
        options: [
          { id: 'true', label: 'True' },
          { id: 'false', label: 'False' }
        ]
      }
    ]
  },
  fields: ['title', 'children'],
  quiz: {
    quizId: 'agent-knowledge',
    version: 1,
    passPercent: 50,
    tasks: [
      {
        id: 'cursor',
        kind: 'single',
        points: 1,
        options: [{ id: 'same' }, { id: 'next' }],
        correct: 'same',
        explanation: 'pending does not end the question; wait again with the unchanged cursor.'
      },
      {
        id: 'read',
        kind: 'true_false',
        points: 1,
        correct: false,
        explanation: 'Only get_response with ackThrough confirms a delivery.'
      }
    ]
  },
  returns: {
    kind: 'quiz_result',
    fields: 'quizId, quizVersion, attemptId, scope, score and possible; only after the user shares the attempt',
    example: {
      quizId: 'agent-knowledge',
      quizVersion: 1,
      attemptId: 'try-1',
      scope: 'aggregate',
      score: 2,
      possible: 2
    }
  }
}

const report: InteractionTemplate = {
  id: 'report',
  version: 1,
  origin: 'app',
  goal: 'report',
  title: 'Interactive report',
  useCase: 'Findings of one revision with evidence or a named gap; the user reads, filters and may pick follow-ups.',
  keywords: ['report', 'findings', 'evidence', 'audit', 'check', 'bericht', 'befund', 'beleg', 'pruf', 'analyse'],
  mode: 'informational',
  content: {
    type: 'compose',
    title: 'MCP review of revision r12',
    children: [
      {
        kind: 'data',
        id: 'findings',
        title: 'Findings',
        columns: [
          { key: 'finding', label: 'Finding', kind: 'text' },
          { key: 'impact', label: 'Impact', kind: 'text' }
        ],
        rows: [
          {
            rowId: 'f1',
            cells: ['Waiting has no upper limit', 'A run can hang'],
            evidence: { sourceId: 'server', revision: 'r12', line: 42 }
          },
          { rowId: 'f2', cells: ['Retry keys are not stored', 'Unverified: no test covers it'] }
        ],
        sources: [{ sourceId: 'server', label: 'src/server.ts', revision: 'r12', path: 'src/server.ts' }]
      },
      {
        kind: 'choice',
        id: 'next',
        label: 'Follow-up',
        optional: true,
        options: [
          { id: 'ticket', label: 'Draft a ticket' },
          { id: 'recheck', label: 'Check again' }
        ]
      }
    ]
  },
  fields: ['title', 'children'],
  returns: {
    kind: 'request',
    fields: 'action and the selected finding ids; only after an explicit user action',
    example: { action: 'follow_up', data: { revision: 'r12', findingIds: ['f1'] } }
  }
}

export const LEARNING_TEMPLATES: readonly InteractionTemplate[] = [quiz, report]
