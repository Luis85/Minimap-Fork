/** Die Bitten um eine Freigabe aus Sicht der Handyseite (checks/11). Teil von `fake-computer.ts`. */
import type { RemoteGrant, RemoteGrantRefusal } from '@src/shared/remote/grants'

/** `control`: ob das Handy freigeben darf; `refuseGrant`: warum eine Entscheidung nicht gilt. */
export function fakeGrants(state: { control: boolean; refuseGrant: RemoteGrantRefusal | undefined }) {
  const grants: RemoteGrant[] = []
  const forbidden = () => new Response('', { status: 403 })
  return {
    grants,
    list: () => (state.control ? Response.json(grants) : forbidden()),
    decide(): Response {
      if (!state.control) return forbidden()
      const reason = state.refuseGrant
      if (reason) return Response.json({ reason }, { status: 409 })
      grants.splice(0)
      return new Response(null, { status: 204 })
    }
  }
}
