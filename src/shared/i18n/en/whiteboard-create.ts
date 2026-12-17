import type { WhiteboardCreateMessages } from '../de/whiteboard-create'

/** "New whiteboard": dialog and triggers (whiteboard-canvas/02). */
export const whiteboardCreate: WhiteboardCreateMessages = {
  open: 'New whiteboard',
  openMore: 'New whiteboard …',
  title: 'New whiteboard',
  name: 'Name',
  target: 'Location',
  create: 'Create',
  creating: 'Creating …',
  cancel: 'Cancel',
  close: 'Close dialog',
  problem: {
    invalid: 'Not a valid file name',
    exists: 'Name already taken'
  }
}
