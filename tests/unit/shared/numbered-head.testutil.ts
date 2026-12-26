/** Zahlen ohne Anführungszeichen im Kopf einer Akte (native-pull-requests/37), für Skript und App. */
const spellings = [
  '0042',
  '1.10',
  '1234e5',
  '0x2A',
  '+5',
  '1e-3',
  '.inf',
  '-0',
  '-.INF',
  '.NaN',
  '3.0',
  '1_000',
  '"0042"'
]

/** Alle Schreibweisen als Felder, in einer Liste und in einer Zeile. */
export const numbers = (indent: string): string =>
  [
    ...spellings.map((text, at) => `z${at}: ${text}`),
    'liste:',
    ...[...spellings, '42'].map((text) => `  - ${text}`),
    `zeile: {a: 0042, b: [1.10, {c: 0x2A}]}`,
    'namen:',
    '  7: 0042',
    '  42: 1.10'
  ]
    .map((line) => indent + line)
    .join('\n')

/** Jede Zahl im Kopf mit dem Feld davor, in der Reihenfolge im Text; Texte gelten mit und ohne Anführungszeichen gleich. */
export const numbersIn = (text: string): string[] =>
  Array.from(
    /^---\n[\s\S]*?\n---\n/
      .exec(text)![0]
      .matchAll(/(?<=(?:^|[\s{[])(?:([\w]+): |- )|\[)(?:"?[-+.]?\d[\w.]*"?|[-+]?\.(?:inf|nan))(?=[\s,}\]])/gim),
    (match) => `${match[1] ?? ''} ${match[0].replace(/^"(1_000)"$/, '$1')}`
  )

/** Bekannte Textfelder, je eines mit einer Zahl, und wie sie heißen. */
export const textFields = (number: string): [field: string, from: RegExp, to: string][] => [
  ['id', /^id: .*$/m, `id: ${number}`],
  ['title', /^title: .*$/m, `title: ${number}`],
  ['branch', /^branch: .*$/m, `branch: ${number}`],
  ['base', /^base: .*$/m, `base: ${number}`],
  ['worktree', /^worktree: .*$/m, `worktree: ${number}`],
  ['arbeitsstand', /^arbeitsstand: .*$/m, `arbeitsstand: ${number}`],
  ['created_at', /^created_at: .*$/m, `created_at: ${number}`],
  ['assignees', /^assignees: .*$/m, `assignees:\n  - ${number}`],
  ['collaborators', /^collaborators: .*$/m, `collaborators:\n  - kim\n  - ${number}`],
  ['claim', /^claim:\n/m, `claim:\n  pending_assignees:\n    - ${number}\n`],
  ['blocked_by', /^blocked_by:.*\n/m, `blocked_by:\n  - ref: ${number}\n`]
]
