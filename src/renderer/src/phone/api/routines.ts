import { remotePaths } from '../../../../shared/remote'
import { routineReply, type RoutineOrder, type RoutineReply } from '../../../../shared/remote/routines'
import { read, type Send } from './sessions'
export async function changeRoutines(send: Send, order: RoutineOrder): Promise<RoutineReply> {
  const reply = read(routineReply, await send(remotePaths.routines, order))
  if ('rows' in reply) return reply
  const { reason } = reply
  if (reason === 'offline' || reason === 'gone' || reason === 'failed') return { reason: 'unavailable' }
  return { reason }
}
