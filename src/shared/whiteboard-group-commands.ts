/**
 * Die Menüs des Gruppenbaums der Whiteboards im Register (`commands.ts`, whiteboards/04): an
 * einer Gruppe in der Seitenleiste „Neue Untergruppe“ und „Gruppe bearbeiten“ (Auflösen steht im
 * Dialog, wie im Clickdummy), an einer Kachel „Gruppe …“. Weitere Einträge ergänzen
 * whiteboards/10 (Kachelmenü) und whiteboard-canvas/02 (Neues Whiteboard in der Gruppe).
 */
import type { Group } from './command-types'

export const whiteboardGroupCommands = {
  'whiteboard-group-subgroup': { title: (m) => m.whiteboards.grouping.newSubgroupMenu },
  'whiteboard-group-edit': { title: (m) => m.whiteboards.grouping.editMenu }
} as const satisfies Group<string, void>

export const whiteboardTileCommands = {
  'whiteboard-tile-group': { title: (m) => m.whiteboards.grouping.assignMenu }
} as const satisfies Group<string, void>

export type WhiteboardGroupCommandId = keyof typeof whiteboardGroupCommands | keyof typeof whiteboardTileCommands
