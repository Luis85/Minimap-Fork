/** „Neues Whiteboard“: Dialog und Auslöser (whiteboard-canvas/02). */
export const whiteboardCreate = {
  open: 'Neues Whiteboard',
  openMore: 'Neues Whiteboard …',
  title: 'Neues Whiteboard',
  name: 'Name',
  target: 'Ziel',
  create: 'Erstellen',
  creating: 'Wird erstellt …',
  cancel: 'Abbrechen',
  close: 'Dialog schließen',
  problem: {
    invalid: 'Kein gültiger Dateiname',
    exists: 'Name bereits vergeben'
  }
}

export type WhiteboardCreateMessages = typeof whiteboardCreate
