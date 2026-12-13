import { exchangeCommand, exchangeResult } from '../agent-inbox/exchange'
import { request } from './define'

export const inboxExchange = { run: request('inbox-exchange.run', { in: exchangeCommand, out: exchangeResult }) }
