/** Das Gespräch und seine Zweige (remote-control/69, 70, 71, 203; Teil von `remote.ts`). */
export const remoteTree = {
  map: 'Mindmap',
  open: (count: number): string =>
    count === 0 ? 'Mindmap' : `Mindmap, ${count === 1 ? '1 Zweig' : `${count} Zweige`}`,
  /** Der Knopf im Kopf; er steht nur da, wenn es mehrere sind. */
  show: (chats: number): string => `Mindmap: ${chats} Chats`,
  toChat: (title: string): string => `Zurück zum Chat: ${title}`,
  openChat: (title: string): string => `Chat öffnen: ${title}`,
  /** Am Feld der Mindmap, wenn die Session gerade nichts annimmt. */
  toOpen: 'Chat öffnen',
  /** Am Feld der Mindmap, wenn es den gewählten Chat nicht mehr gibt. */
  other: 'Anderer Chat',
  /** Am gewählten Knoten: Dorthin geht, was man schreibt; noch ein Tipp öffnet ihn. */
  active: 'Gewählt, noch einmal tippen öffnet den Chat',
  choose: 'Mindmap wählen',
  of: (title: string): string => `Zweig von „${title}“`,
  under: (title: string): string => `Zweige unter „${title}“`,
  more: (count: number): string => (count === 1 ? '1 weiterer Zweig' : `${count} weitere Zweige`),
  fewer: 'Weniger Zweige',
  branches: (count: number): string => (count === 1 ? '1 Zweig' : `${count} Zweige`),
  chats: (count: number): string => (count === 1 ? '1 Chat' : `${count} Chats`),
  /** Die Zeile, mit der ein Zweig beginnt. */
  from: (title: string): string => `aus „${title}“`,
  merged: (count: number): string => `Aus ${count} Zweigen`,
  /** Die Antwort, ab der die Nachricht abzweigt. */
  at: (text: string): string => `ab „${text}“`,
  atEnd: 'Am Ende weiter',
  thought: 'Gedanke',
  /** Das Eingabefeld der Mindmap: ab welchem Chat. */
  after: (title: string): string => `Ab „${title}“`,
  merge: 'Zusammenführen',
  pick: 'Zweige antippen',
  most: (count: number): string => `Höchstens ${count} Zweige`,
  task: 'Was soll daraus entstehen?',
  concept: (count: number): string => (count < 2 ? 'Konzept' : `Konzept aus ${count}`),
  /** Die erste Nachricht, wenn niemand etwas dazu schrieb. */
  conceptOf: (title: string): string => `Konzept: ${title}`,
  archive: (branches: number): string =>
    branches === 0 ? 'Archivieren' : branches === 1 ? 'Mit 1 Zweig archivieren' : `Mit ${branches} Zweigen archivieren`
}
