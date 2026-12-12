/** Einstieg von src/main/studio: nur, was andere Ordner brauchen (codebase-quality/77). */
export { createStudioAssignments, type StudioAssignments } from './assignments'
export { prototypeEntry, readStudio } from './read'
export { createStudioWatch, type StudioWatch } from './watch'
export { changePrototype, createPrototype, removePrototype } from './write'
export { createStudioSources } from './sources'
export { changeNote, createNote, removeNote, restoreNote } from './note-write'
export { createNotesWatch } from './notes-watch'
