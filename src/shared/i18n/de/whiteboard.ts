/** Das Whiteboard über der App (app-whiteboards/02). */
export const whiteboard = {
  /** Der Umschalter in der Titelzeile und der Name der Fläche über der App. */
  overApp: 'Auf der App zeichnen',
  /** Name der Leiste mit den Werkzeugen. */
  board: 'Whiteboard',
  tools: { laser: 'Laserpointer', pen: 'Stift', arrow: 'Pfeil' },
  inks: { white: 'Weiß', blue: 'Blau', yellow: 'Gelb', red: 'Rot' },
  note: 'Notiz',
  deleteNote: 'Notiz löschen',
  undo: 'Rückgängig',
  clear: 'Alles löschen',
  close: 'Whiteboard schließen'
}

export type WhiteboardMessages = typeof whiteboard
