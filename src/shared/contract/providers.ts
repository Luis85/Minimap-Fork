import * as v from 'valibot'
import { offerRequest, providerOffer, providerTarget } from '../sessions/provider-offer'
import { none, request } from './define'

export const providers = {
  targets: request('providers.targets', { in: none, out: v.array(providerTarget), reads: true }),
  offer: request('providers.offer', { in: offerRequest, out: providerOffer, reads: true })
}
