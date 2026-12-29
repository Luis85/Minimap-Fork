/** Die Bitten um eine Freigabe aus Sicht der Handyseite (checks/11). Teil von `fake-computer.ts`. */
import type { RemoteGrant, RemoteGrantRefusal } from '@src/shared/remote/grants'

/** `mayControl`: ob das Handy freigeben darf; `refusal`: warum eine Entscheidung nicht gilt. */
export function fakeGrants(mayControl: () => boolean, refusal: () => RemoteGrantRefusal | undefined) {
  const grants: RemoteGrant[] = []
  const forbidden = () => new Response('', { status: 403 })
  return {
    grants,
    list: () => (mayControl() ? Response.json(grants) : forbidden()),
    decide(): Response {
      if (!mayControl()) return forbidden()
      const reason = refusal()
      if (reason) return Response.json({ reason }, { status: 409 })
      grants.splice(0)
      return new Response(null, { status: 204 })
    }
  }
}
