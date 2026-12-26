/** Die Überschriften aus native-pull-requests/36, die in einer Beschreibung und in der Akte selbst stehen können. */
export const headings = [
  '## Kommentare',
  '## Übergaben',
  '## Mitarbeit',
  '## Kommentare auf GitHub',
  '## Kommentare zum Code',
  '## Mitarbeit am Projekt'
]

/** Eine Beschreibung mit dieser Überschrift und einem weiteren Abschnitt danach; `word` steht in jeder ihrer Zeilen. */
export const describing = (heading: string, word: string): string =>
  `${word} oben\n\n${heading}\n\n${word} darunter\n\n## Danach\n\n${word} danach`

/** Eigene Zeilen in allen drei Abschnitten der Akte. */
export const ownSections = '## Kommentare\n\n- meins 1\n\n## Übergaben\n\n- meins 2\n\n## Mitarbeit\n\n- meins 3'

/** Der Text unter dem Kopf einer Akte. */
export const bodyOf = (text: string): string => /^---\n[\s\S]*?\n---\n([\s\S]*)$/.exec(text)![1]!
export const countOf = (text: string, part: string): number => text.split(part).length - 1
