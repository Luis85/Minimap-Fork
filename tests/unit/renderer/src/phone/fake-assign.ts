/** Zu welchem Agenten eine Session gehört, aus Sicht der Handyseite (remote-control/535). Teil von `fake-computer.ts`. */
import type { RemoteRow } from '@src/shared/remote'
import type { AssignRefusal, RemoteAssignment } from '@src/shared/remote/agent-sessions'

export const fakeAssign =
  (rows: RemoteRow[], state: { control: boolean; refuseAssign?: AssignRefusal | undefined }) =>
  ({ session, more, agent }: RemoteAssignment): Response => {
    if (!state.control) return new Response('', { status: 403 })
    if (state.refuseAssign) return Response.json({ reason: state.refuseAssign })
    for (const row of rows.filter(({ id }) => id === session || more.includes(id))) {
      delete row.agent
      if (agent !== undefined) row.agent = agent
    }
    return Response.json({})
  }
